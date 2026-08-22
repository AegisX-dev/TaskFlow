import { emailQueue } from './jobs.queue.js';
import { NotFoundError } from '../../middleware/error.middleware.js';
import { ERROR_CODES, JobResponse, JobStatus } from '@taskflow/shared';

export class JobsService {
  async getJobById(jobId: string): Promise<JobResponse> {
    const job = await emailQueue.getJob(jobId);

    if (!job) {
      throw new NotFoundError(`Job with ID '${jobId}' not found`, ERROR_CODES.JOB_NOT_FOUND);
    }

    const state = await job.getState();

    let status: JobStatus = 'pending';
    if (state === 'active') {
      status = 'active';
    } else if (state === 'completed') {
      status = 'completed';
    } else if (state === 'failed') {
      status = 'failed';
    } else if (state === 'waiting' || state === 'delayed' || state === 'prioritized') {
      status = 'pending';
    }

    return {
      id: job.id!,
      status,
      data: job.data,
      attemptsMade: job.attemptsMade,
      failedReason: job.failedReason || null,
      processedOn: job.processedOn || null,
      finishedOn: job.finishedOn || null,
      createdAt: job.timestamp,
    };
  }
}

export const jobsService = new JobsService();
