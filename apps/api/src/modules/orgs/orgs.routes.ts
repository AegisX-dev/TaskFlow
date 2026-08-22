import { FastifyInstance } from 'fastify';
import { orgsController } from './orgs.controller.js';
import { authenticate, requireRole } from '../../middleware/auth.middleware.js';

export async function orgsRoutes(fastify: FastifyInstance) {
  fastify.addHook('preHandler', authenticate);

  fastify.get('/', {
    schema: {
      tags: ['Organizations'],
      summary: 'Get current organization details',
      security: [{ bearerAuth: [] }],
    },
    handler: orgsController.getOrganization.bind(orgsController),
  });

  fastify.get('/members', {
    schema: {
      tags: ['Organizations'],
      summary: 'List organization members',
      security: [{ bearerAuth: [] }],
    },
    handler: orgsController.listMembers.bind(orgsController),
  });

  fastify.post('/members', {
    preHandler: [requireRole(['org_admin'])],
    schema: {
      tags: ['Organizations'],
      summary: 'Add a new member to organization (org_admin only)',
      security: [{ bearerAuth: [] }],
    },
    handler: orgsController.addMember.bind(orgsController),
  });
}
