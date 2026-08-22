import { FastifyInstance } from 'fastify';
import { jobsController } from './jobs.controller.js';
import { authenticate } from '../../middleware/auth.middleware.js';

export async function jobsRoutes(fastify: FastifyInstance) {
  fastify.addHook('preHandler', authenticate);

  fastify.get('/:id', {
    schema: {
      tags: ['Jobs'],
      summary: 'Get status and metadata of a background job',
      description: 'Returns job state (pending, active, completed, failed) with retry counts and execution metadata.',
      security: [{ bearerAuth: [] }],
    },
    handler: jobsController.getJob.bind(jobsController),
  });
}
