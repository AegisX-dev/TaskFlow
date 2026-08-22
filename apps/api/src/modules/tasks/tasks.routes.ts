import { FastifyInstance } from 'fastify';
import { tasksController } from './tasks.controller.js';
import { authenticate } from '../../middleware/auth.middleware.js';

export async function tasksRoutes(fastify: FastifyInstance) {
  fastify.addHook('preHandler', authenticate);

  // Project-nested routes
  fastify.post('/projects/:projectId/tasks', {
    schema: {
      tags: ['Tasks'],
      summary: 'Create a new task in a project',
      security: [{ bearerAuth: [] }],
    },
    handler: tasksController.createTask.bind(tasksController),
  });

  fastify.get('/projects/:projectId/tasks', {
    schema: {
      tags: ['Tasks'],
      summary: 'List tasks in a project with filtering & pagination',
      security: [{ bearerAuth: [] }],
    },
    handler: tasksController.listTasks.bind(tasksController),
  });

  // Global task routes
  fastify.get('/tasks/search', {
    schema: {
      tags: ['Tasks'],
      summary: 'Full-text search on task title & description (Bonus)',
      security: [{ bearerAuth: [] }],
    },
    handler: tasksController.searchTasks.bind(tasksController),
  });

  fastify.patch('/tasks/bulk-status', {
    schema: {
      tags: ['Tasks'],
      summary: 'Bulk update task status across multiple tasks (Bonus)',
      security: [{ bearerAuth: [] }],
    },
    handler: tasksController.bulkUpdateStatus.bind(tasksController),
  });

  fastify.get('/tasks/:id', {
    schema: {
      tags: ['Tasks'],
      summary: 'Get task by ID with assignments & comments',
      security: [{ bearerAuth: [] }],
    },
    handler: tasksController.getTaskById.bind(tasksController),
  });

  fastify.patch('/tasks/:id', {
    schema: {
      tags: ['Tasks'],
      summary: 'Update task',
      security: [{ bearerAuth: [] }],
    },
    handler: tasksController.updateTask.bind(tasksController),
  });

  fastify.delete('/tasks/:id', {
    schema: {
      tags: ['Tasks'],
      summary: 'Soft delete task',
      security: [{ bearerAuth: [] }],
    },
    handler: tasksController.deleteTask.bind(tasksController),
  });

  // Task Assignment & Async Notification Queue
  fastify.post('/tasks/:id/assign', {
    schema: {
      tags: ['Tasks'],
      summary: 'Assign user to task & enqueue async email notification',
      description: 'Persists assignment in database and enqueues BullMQ background job with 5-second deduplication lock.',
      security: [{ bearerAuth: [] }],
    },
    handler: tasksController.assignUser.bind(tasksController),
  });

  fastify.delete('/tasks/:id/assign/:userId', {
    schema: {
      tags: ['Tasks'],
      summary: 'Unassign user from task',
      security: [{ bearerAuth: [] }],
    },
    handler: tasksController.unassignUser.bind(tasksController),
  });
}
