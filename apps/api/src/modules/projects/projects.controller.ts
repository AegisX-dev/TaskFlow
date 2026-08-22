import { FastifyReply, FastifyRequest } from 'fastify';
import { projectsService } from './projects.service.js';
import {
  createProjectSchema,
  updateProjectSchema,
  paginationQuerySchema,
  JwtPayload,
} from '@taskflow/shared';

export class ProjectsController {
  async createProject(request: FastifyRequest, reply: FastifyReply) {
    const user = request.user as JwtPayload;
    const validatedInput = createProjectSchema.parse(request.body);
    const project = await projectsService.createProject(user.orgId, validatedInput);
    return reply.status(201).send(project);
  }

  async listProjects(request: FastifyRequest, reply: FastifyReply) {
    const user = request.user as JwtPayload;
    const query = paginationQuerySchema.parse(request.query);
    const result = await projectsService.listProjects(
      user.orgId,
      query.page,
      query.limit
    );
    return reply.status(200).send(result);
  }

  async getProjectById(
    request: FastifyRequest,
    reply: FastifyReply
  ) {
    const user = request.user as JwtPayload;
    const { id } = request.params as { id: string };
    const project = await projectsService.getProjectById(id, user.orgId);
    return reply.status(200).send(project);
  }

  async updateProject(
    request: FastifyRequest,
    reply: FastifyReply
  ) {
    const user = request.user as JwtPayload;
    const { id } = request.params as { id: string };
    const validatedInput = updateProjectSchema.parse(request.body);
    const project = await projectsService.updateProject(
      id,
      user.orgId,
      validatedInput
    );
    return reply.status(200).send(project);
  }

  async deleteProject(
    request: FastifyRequest,
    reply: FastifyReply
  ) {
    const user = request.user as JwtPayload;
    const { id } = request.params as { id: string };
    await projectsService.deleteProject(id, user.orgId);
    return reply.status(200).send({ message: 'Project successfully deleted' });
  }
}

export const projectsController = new ProjectsController();
