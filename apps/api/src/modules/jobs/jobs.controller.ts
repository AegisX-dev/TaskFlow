import { FastifyReply, FastifyRequest } from 'fastify';
import { jobsService } from './jobs.service.js';

export class JobsController {
  async getJob(request: FastifyRequest, reply: FastifyReply) {
    const { id } = request.params as { id: string };
    const job = await jobsService.getJobById(id);
    return reply.status(200).send(job);
  }
}

export const jobsController = new JobsController();
