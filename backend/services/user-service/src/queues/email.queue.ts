// src/lib/queue/email.queue.ts

import { Queue } from "bullmq";
import { bindRedisErrors, getRedisConnection } from "../lib/redis.connection";

export interface EmailJobData {
  to: string;
  subject: string;
  html: string;
  recordId?: string; // ✅ ADD THIS
  logId?: string;      // ✅ add this
  campaignId?: string; // ✅ add this
}

let emailQueueInstance: Queue<EmailJobData> | undefined;

function createEmailQueue() {
  if (!emailQueueInstance) {
    emailQueueInstance = new Queue<EmailJobData>("email-queue", {
      connection: getRedisConnection(),
    });
    bindRedisErrors(emailQueueInstance);
  }
  return emailQueueInstance;
}

/** Lazy so importing this module does not crash the API when queue Redis is unset. */
export const emailQueue = new Proxy({} as Queue<EmailJobData>, {
  get(_target, prop) {
    const queue = createEmailQueue();
    const value = Reflect.get(queue, prop, queue);
    return typeof value === "function" ? value.bind(queue) : value;
  },
});