import { FastifyInstance } from 'fastify';
import { commentsController } from './comments.controller.js';
import { authenticate } from '../../middleware/auth.middleware.js';

export async function commentsRoutes(fastify: FastifyInstance) {
  fastify.addHook('preHandler', authenticate);

  fastify.post('/tasks/:id/comments', {
    schema: {
      tags: ['Comments'],
      summary: 'Add a comment to a task',
      security: [{ bearerAuth: [] }],
    },
    handler: commentsController.addComment.bind(commentsController),
  });

  fastify.get('/tasks/:id/comments', {
    schema: {
      tags: ['Comments'],
      summary: 'List comments for a task',
      security: [{ bearerAuth: [] }],
    },
    handler: commentsController.listComments.bind(commentsController),
  });
}
