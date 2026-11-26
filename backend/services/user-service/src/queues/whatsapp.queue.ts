import { Queue } from "bullmq";
import {
  bindRedisErrors,
  getRedisConnection,
  isRedisQuotaPaused,
} from "../lib/redis.connection";

/** Per-recipient Meta send */
export interface WhatsAppSendJobData {
  to: string;
  templateName: string;
  variables: string[];
  language?: string;
  headerImageUrl?: string;
  headerMediaId?: string;
  headerFormat?: string;
  recordId?: string;
  logId?: string;
  campaignId?: string;
  carouselCards?: Array<{
    imageUrl: string;
    title: string;
    details: string;
    buttonSuffix: string;
  }>;
}

/** CRM audience fan-out (runs once per campaign after 202 Accepted) */
export interface WhatsAppCrmFanoutJobData {
  campaignId: string;
  templateName: string;
  language: string;
  variableCount: number;
  phoneKey: string;
  filter: Record<string, unknown>;
  requestedHeaderImageUrl?: string;
  carouselCards?: Array<{
    imageUrl: string;
    title: string;
    details: string;
    buttonSuffix: string;
  }>;
}

/** CSV/XLSX fan-out */
export interface WhatsAppCsvFanoutJobData {
  campaignId: string;
  templateName: string;
  language: string;
  category: string;
  expectedVars: number;
  fieldMapping: Record<string, string>;
  phoneField: string;
  baseDelayMs: number;
  requestedHeaderImageUrl?: string;
  rows: Record<string, string>[];
  carouselCards?: Array<{
    imageUrl: string;
    title: string;
    details: string;
    buttonSuffix: string;
  }>;
}

export type WhatsAppJobData =
  | WhatsAppSendJobData
  | WhatsAppCrmFanoutJobData
  | WhatsAppCsvFanoutJobData;

let whatsappQueueInstance: Queue<WhatsAppJobData> | undefined;

function createWhatsAppQueue() {
  if (!whatsappQueueInstance) {
    whatsappQueueInstance = new Queue<WhatsAppJobData>("whatsapp-queue", {
      connection: getRedisConnection(),
      defaultJobOptions: {
        removeOnComplete: 1000,
        removeOnFail: 5000,
        attempts: 3,
        backoff: { type: "exponential", delay: 5000 },
      },
    });
    bindRedisErrors(whatsappQueueInstance);
  }
  return whatsappQueueInstance;
}

/** Lazy so importing this module does not crash the API when queue Redis is unset. */
export const whatsappQueue = new Proxy({} as Queue<WhatsAppJobData>, {
  get(_target, prop) {
    const queue = createWhatsAppQueue();
    const value = Reflect.get(queue, prop, queue);
    return typeof value === "function" ? value.bind(queue) : value;
  },
});

/**
 * With maxRetriesPerRequest: null, queue.add waits forever while Redis is
 * unreachable, and nginx returns 504 at 60s. Fail fast instead.
 */
export async function addWhatsAppJobWithTimeout(
  ...args: Parameters<typeof whatsappQueue.add>
) {
  // Must stay above the 5s max reconnect delay and below nginx's 60s timeout.
  const timeoutMs = Number(process.env.QUEUE_ADD_TIMEOUT_MS || 20000);
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      whatsappQueue.add(...args),
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () =>
            reject(
              new Error(
                isRedisQuotaPaused()
                  ? "Redis request limit is used up — point REDIS_URL to a self-hosted Redis"
                  : `Redis did not respond within ${timeoutMs / 1000}s — check REDIS_URL and that Redis is reachable from this server`,
              ),
            ),
          timeoutMs,
        );
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/** Add a scheduled batch atomically, failing fast when Redis is unavailable. */
export async function addWhatsAppJobsWithTimeout(
  jobs: Parameters<typeof whatsappQueue.addBulk>[0],
) {
  const timeoutMs = Number(process.env.QUEUE_ADD_TIMEOUT_MS || 10000);
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      whatsappQueue.addBulk(jobs),
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () =>
            reject(
              new Error(
                `Redis did not respond within ${timeoutMs / 1000}s — check REDIS_URL and that Redis is reachable from this server`,
              ),
            ),
          timeoutMs,
        );
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}
