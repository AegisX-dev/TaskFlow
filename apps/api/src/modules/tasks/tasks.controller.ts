import { FastifyReply, FastifyRequest } from 'fastify';
import { tasksService } from './tasks.service.js';
import {
  createTaskSchema,
  updateTaskSchema,
  bulkUpdateTaskStatusSchema,
  assignTaskSchema,
  paginationQuerySchema,
  JwtPayload,
} from '@taskflow/shared';

export class TasksController {
  async createTask(request: FastifyRequest, reply: FastifyReply) {
    const user = request.user as JwtPayload;
    const { projectId } = request.params as { projectId: string };
    const validatedInput = createTaskSchema.parse(request.body);
    const task = await tasksService.createTask(
      projectId,
      user.orgId,
      user.userId,
      validatedInput
    );
    return reply.status(201).send(task);
  }

  async listTasks(request: FastifyRequest, reply: FastifyReply) {
    const user = request.user as JwtPayload;
    const { projectId } = request.params as { projectId: string };
    const query = paginationQuerySchema.parse(request.query);
    const result = await tasksService.listTasks(
      projectId,
      user.orgId,
      query
    );
    return reply.status(200).send(result);
  }

  async getTaskById(request: FastifyRequest, reply: FastifyReply) {
    const user = request.user as JwtPayload;
    const { id } = request.params as { id: string };
    const task = await tasksService.getTaskById(id, user.orgId);
    return reply.status(200).send(task);
  }

  async updateTask(request: FastifyRequest, reply: FastifyReply) {
    const user = request.user as JwtPayload;
    const { id } = request.params as { id: string };
    const validatedInput = updateTaskSchema.parse(request.body);
    const task = await tasksService.updateTask(
      id,
      user.orgId,
      validatedInput
    );
    return reply.status(200).send(task);
  }

  async bulkUpdateStatus(request: FastifyRequest, reply: FastifyReply) {
    const user = request.user as JwtPayload;
    const validatedInput = bulkUpdateTaskStatusSchema.parse(request.body);
    const result = await tasksService.bulkUpdateStatus(
      user.orgId,
      validatedInput
    );
    return reply.status(200).send(result);
  }

  async deleteTask(request: FastifyRequest, reply: FastifyReply) {
    const user = request.user as JwtPayload;
    const { id } = request.params as { id: string };
    await tasksService.deleteTask(id, user.orgId);
    return reply.status(200).send({ message: 'Task successfully deleted' });
  }

  async searchTasks(request: FastifyRequest, reply: FastifyReply) {
    const user = request.user as JwtPayload;
    const q = (request.query as { q?: string }).q || '';
    const results = await tasksService.searchTasks(user.orgId, q);
    return reply.status(200).send({ data: results });
  }

  async assignUser(request: FastifyRequest, reply: FastifyReply) {
    const user = request.user as JwtPayload;
    const { id } = request.params as { id: string };
    const validatedInput = assignTaskSchema.parse(request.body);
    const simulateFailure = (request.body as { simulateFailure?: boolean })?.simulateFailure;

    const result = await tasksService.assignUser(
      id,
      user.orgId,
      user.userId,
      validatedInput.userId,
      simulateFailure
    );
    return reply.status(200).send(result);
  }

  async unassignUser(request: FastifyRequest, reply: FastifyReply) {
    const user = request.user as JwtPayload;
    const { id, userId } = request.params as { id: string; userId: string };
    await tasksService.unassignUser(id, user.orgId, userId);
    return reply.status(200).send({ message: 'User successfully unassigned from task' });
  }
}

export const tasksController = new TasksController();
