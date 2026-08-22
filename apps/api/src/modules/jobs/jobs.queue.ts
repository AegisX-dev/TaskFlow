import { Queue } from 'bullmq';
import { redisConnection, redisClient } from '../../config/redis.js';
import { QUEUE_NAMES } from '@taskflow/shared';

export interface EmailJobData {
  taskId: string;
  taskTitle: string;
  userId: string;
  userEmail: string;
  userName: string;
  orgId: string;
  assignedByUserId: string;
  assignedByUserName: string;
  timestamp: string;
  simulateFailure?: boolean;
}

export const emailQueue = new Queue<EmailJobData>(QUEUE_NAMES.EMAIL_NOTIFICATIONS, {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 1000, // 1s -> 2s -> 4s
    },
    removeOnComplete: {
      age: 3600, // Keep completed jobs for 1 hour for inspection
      count: 1000,
    },
    removeOnFail: false, // Keep in failed queue (DLQ) for inspection
  },
});

/**
 * Enqueues an email notification with a 5-second deduplication lock (Bonus)
 */
export async function enqueueTaskAssignmentEmail(
  data: EmailJobData,
  opts?: { simulateFailure?: boolean }
): Promise<{ jobId: string; deduplicated: boolean }> {
  const dedupKey = `dedup:assign:${data.taskId}:${data.userId}`;

  // Check 5-second deduplication lock in Redis
  const isDuplicate = await redisClient.get(dedupKey);
  if (isDuplicate) {
    console.log(`[Queue] Deduplicated assignment email for Task: ${data.taskId} User: ${data.userId}`);
    return { jobId: isDuplicate, deduplicated: true };
  }

  // Enqueue job with BullMQ
  const job = await emailQueue.add(
    'task-assigned-email',
    {
      ...data,
      simulateFailure: opts?.simulateFailure,
    },
    {
      jobId: `assign-${data.taskId}-${data.userId}-${Date.now()}`,
    }
  );

  // Set 5-second TTL lock in Redis
  await redisClient.set(dedupKey, job.id!, 'EX', 5);

  return { jobId: job.id!, deduplicated: false };
}
