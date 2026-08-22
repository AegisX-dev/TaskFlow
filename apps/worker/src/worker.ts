import { Worker, Job } from 'bullmq';
import { emailService } from './email-service.js';
import { QUEUE_NAMES } from '@taskflow/shared';
import dotenv from 'dotenv';
import { resolve } from 'path';

dotenv.config({ path: resolve(process.cwd(), '../../.env') });
dotenv.config({ path: resolve(process.cwd(), '.env') });

const redisConnection = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379', 10),
  password: process.env.REDIS_PASSWORD || undefined,
  maxRetriesPerRequest: null,
};

export function startEmailWorker() {
  console.log('⚡ Starting TaskFlow BullMQ Email Worker...');
  console.log(`📡 Connected to Redis on ${redisConnection.host}:${redisConnection.port}`);
  console.log('⏳ Configuration: 3 Retries, Exponential Backoff (1s -> 2s -> 4s), Global Rate Limit: 50 emails/min');

  const worker = new Worker(
    QUEUE_NAMES.EMAIL_NOTIFICATIONS,
    async (job: Job) => {
      console.log(`[Worker] Processing Job ID: ${job.id} (Attempt ${job.attemptsMade + 1}/3)`);

      // Support intentional failure simulation to test retry and DLQ
      if (job.data.simulateFailure) {
        console.warn(`⚠️ [Worker] Simulated failure triggered for Job ID: ${job.id}`);
        throw new Error('Simulated SMTP connection timeout failure');
      }

      const result = await emailService.sendTaskAssignmentEmail({
        to: job.data.userEmail,
        recipientName: job.data.userName,
        taskTitle: job.data.taskTitle,
        assignedByName: job.data.assignedByUserName,
        taskId: job.data.taskId,
        orgId: job.data.orgId,
      });

      return result;
    },
    {
      connection: redisConnection,
      concurrency: parseInt(process.env.WORKER_CONCURRENCY || '5', 10),
      // Bonus: Global email rate limit — 50 emails/minute
      limiter: {
        max: parseInt(process.env.EMAIL_RATE_LIMIT_MAX || '50', 10),
        duration: parseInt(process.env.EMAIL_RATE_LIMIT_DURATION_MS || '60000', 10),
      },
    }
  );

  worker.on('completed', (job: Job) => {
    console.log(`✅ [Worker] Job ${job.id} COMPLETED successfully in ${Date.now() - job.timestamp}ms`);
  });

  worker.on('failed', (job: Job | undefined, err: Error) => {
    if (!job) return;

    if (job.attemptsMade < 3) {
      const nextDelaySeconds = Math.pow(2, job.attemptsMade - 1);
      console.warn(
        `🔄 [Worker] Job ${job.id} FAILED (Attempt ${job.attemptsMade}/3). Retrying in ${nextDelaySeconds}s... Reason: ${err.message}`
      );
    } else {
      console.error(
        `☠️ [Worker] Job ${job.id} EXHAUSTED ALL 3 RETRIES. Moved to Dead-Letter Queue (DLQ). Reason: ${err.message}`
      );
    }
  });

  worker.on('error', (err) => {
    console.error('❌ [Worker] Worker error:', err.message);
  });

  return worker;
}
