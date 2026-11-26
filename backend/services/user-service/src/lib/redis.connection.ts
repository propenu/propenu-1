import dotenv from "dotenv";
import type { RedisOptions } from "ioredis";
import path from "path";

dotenv.config({
  path: path.resolve(process.cwd(), process.env.ENV_FILE || ".env"),
  quiet: true,
});

const QUOTA_RETRY_MS = 5 * 60 * 1000;
const MAX_RECONNECT_DELAY_MS = 5000;
const ERROR_LOG_INTERVAL_MS = 60 * 1000;
let lastQuotaErrorAt = 0;
let lastQuotaLogAt = 0;
const lastErrorLogAt = new Map<string, number>();

function isQuotaError(err: unknown): boolean {
  const message = err instanceof Error ? err.message : String(err || "");
  return message.includes("max requests limit");
}

/** Clears on its own once no quota error has been seen for QUOTA_RETRY_MS. */
export function isRedisQuotaPaused(): boolean {
  return lastQuotaErrorAt > 0 && Date.now() - lastQuotaErrorAt < QUOTA_RETRY_MS;
}

/** One line per message per minute. Stops the reconnect loop from dumping the BullMQ script. */
export function noteRedisError(err: unknown) {
  const now = Date.now();
  if (!isQuotaError(err)) {
    const message = err instanceof Error ? err.message : String(err || "Redis error");
    if (now - (lastErrorLogAt.get(message) || 0) < ERROR_LOG_INTERVAL_MS) return;
    lastErrorLogAt.set(message, now);
    console.error("Redis error:", message);
    return;
  }
  lastQuotaErrorAt = now;
  if (now - lastQuotaLogAt < QUOTA_RETRY_MS) return;
  lastQuotaLogAt = now;
  console.warn(
    "Redis paused: provider request limit is used up. Workers will retry in 5 minutes.",
  );
}

export function bindRedisErrors(client: {
  on(event: "error", listener: (err: Error) => void): void;
}) {
  client.on("error", (err) => noteRedisError(err));
}

/** Long wait only while Upstash is over quota; otherwise reconnect within 5s. */
function retryStrategy(times: number): number {
  if (isRedisQuotaPaused()) return QUOTA_RETRY_MS;
  return Math.min(times * 1000, MAX_RECONNECT_DELAY_MS);
}

/**
 * BullMQ needs a Redis TCP endpoint (not the Upstash REST API).
 * Prefer REDIS_URL (self-hosted, e.g. redis://:pw@127.0.0.1:6379);
 * UPSTASH_QUEUE_REDIS_URL is kept as a legacy fallback.
 */
const queueRedisEnvName = () =>
  process.env.REDIS_URL?.trim() ? "REDIS_URL" : "UPSTASH_QUEUE_REDIS_URL";

/** The HTTP API can run without a queue Redis endpoint. */
export function isRedisQueueConfigured(): boolean {
  return Boolean(process.env[queueRedisEnvName()]?.trim());
}

const buildRedisConnection = (): RedisOptions => {
  const envName = queueRedisEnvName();
  const redisUrl = process.env[envName]?.trim();
  if (!redisUrl) {
    throw new Error(
      "REDIS_URL is required for BullMQ (e.g. redis://:password@127.0.0.1:6379).",
    );
  }

  let parsed: URL;
  try {
    parsed = new URL(redisUrl);
  } catch {
    throw new Error(`${envName} must be a valid redis:// or rediss:// URL`);
  }
  if (parsed.protocol !== "redis:" && parsed.protocol !== "rediss:") {
    throw new Error(`${envName} must use redis:// or rediss://`);
  }
  const useTls = parsed.protocol === "rediss:";
  const db = Number(parsed.pathname.replace("/", "") || 0);

  return {
    host: parsed.hostname,
    port: Number(parsed.port || 6379),
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
    connectTimeout: 15000,
    keepAlive: 10000,
    retryStrategy,
    ...(parsed.username
      ? { username: decodeURIComponent(parsed.username) }
      : {}),
    ...(parsed.password
      ? { password: decodeURIComponent(parsed.password) }
      : {}),
    ...(db ? { db } : {}),
    ...(useTls ? { tls: {} } : {}),
  };
};

let cachedConnection: RedisOptions | undefined;

/** Built on first use so a missing queue URL does not stop the user API from booting. */
export function getRedisConnection(): RedisOptions {
  if (!cachedConnection) cachedConnection = buildRedisConnection();
  return cachedConnection;
}

export function describeRedisTarget(): string {
  const { host, port, tls } = getRedisConnection();
  return `${host}:${port} (tls=${tls ? "on" : "off"})`;
}
