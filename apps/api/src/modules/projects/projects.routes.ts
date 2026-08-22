import { FastifyInstance } from 'fastify';
import { projectsController } from './projects.controller.js';
import { authenticate, requireRole } from '../../middleware/auth.middleware.js';

export async function projectsRoutes(fastify: FastifyInstance) {
  fastify.addHook('preHandler', authenticate);

  fastify.post('/', {
    schema: {
      tags: ['Projects'],
      summary: 'Create a new project',
      security: [{ bearerAuth: [] }],
    },
    handler: projectsController.createProject.bind(projectsController),
  });

  fastify.get('/', {
    schema: {
      tags: ['Projects'],
      summary: 'List projects for current organization',
      security: [{ bearerAuth: [] }],
    },
    handler: projectsController.listProjects.bind(projectsController),
  });

  fastify.get('/:id', {
    schema: {
      tags: ['Projects'],
      summary: 'Get project details with task counts dashboard',
      security: [{ bearerAuth: [] }],
    },
    handler: projectsController.getProjectById.bind(projectsController),
  });

  fastify.patch('/:id', {
    schema: {
      tags: ['Projects'],
      summary: 'Update project',
      security: [{ bearerAuth: [] }],
    },
    handler: projectsController.updateProject.bind(projectsController),
  });

  fastify.delete('/:id', {
    preHandler: [requireRole(['org_admin'])],
    schema: {
      tags: ['Projects'],
      summary: 'Soft delete project (org_admin only)',
      security: [{ bearerAuth: [] }],
    },
    handler: projectsController.deleteProject.bind(projectsController),
  });
}
