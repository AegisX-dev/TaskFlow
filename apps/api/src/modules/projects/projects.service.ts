import { eq, and, isNull, desc, count } from 'drizzle-orm';
import { db } from '../../db/index.js';
import { projects, tasks } from '../../db/schema.js';
import { ForbiddenError, NotFoundError, AppError } from '../../middleware/error.middleware.js';
import {
  ERROR_CODES,
  CreateProjectInput,
  UpdateProjectInput,
  OffsetPaginatedResponse,
  Project,
  TaskStatus,
} from '@taskflow/shared';

export class ProjectsService {
  /**
   * Create a project scoped to organization
   */
  async createProject(orgId: string, input: CreateProjectInput): Promise<Project> {
    const [project] = await db
      .insert(projects)
      .values({
        orgId,
        name: input.name,
        description: input.description,
      })
      .returning();

    if (!project) {
      throw new AppError('Failed to create project', 500, ERROR_CODES.INTERNAL_SERVER_ERROR);
    }

    return {
      id: project.id,
      orgId: project.orgId,
      name: project.name,
      description: project.description,
      createdAt: project.createdAt.toISOString(),
      updatedAt: project.updatedAt.toISOString(),
      deletedAt: project.deletedAt ? project.deletedAt.toISOString() : null,
    };
  }

  /**
   * List projects for tenant with pagination
   */
  async listProjects(
    orgId: string,
    page: number = 1,
    limit: number = 20
  ): Promise<OffsetPaginatedResponse<Project>> {
    const offset = (page - 1) * limit;

    // Fetch paginated projects
    const rows = await db
      .select()
      .from(projects)
      .where(and(eq(projects.orgId, orgId), isNull(projects.deletedAt)))
      .orderBy(desc(projects.createdAt))
      .limit(limit)
      .offset(offset);

    // Get total count for tenant
    const countResult = await db
      .select({ totalCount: count() })
      .from(projects)
      .where(and(eq(projects.orgId, orgId), isNull(projects.deletedAt)));

    const totalCount = countResult[0]?.totalCount ?? 0;

    return {
      data: rows.map((p) => ({
        id: p.id,
        orgId: p.orgId,
        name: p.name,
        description: p.description,
        createdAt: p.createdAt.toISOString(),
        updatedAt: p.updatedAt.toISOString(),
        deletedAt: p.deletedAt ? p.deletedAt.toISOString() : null,
      })),
      total: Number(totalCount),
      page,
      limit,
    };
  }

  /**
   * Get single project with status breakdown dashboard
   * Checks multi-tenant isolation: Returns 403 Forbidden if project belongs to another org
   */
  async getProjectById(projectId: string, orgId: string): Promise<Project> {
    const [project] = await db
      .select()
      .from(projects)
      .where(and(eq(projects.id, projectId), isNull(projects.deletedAt)));

    if (!project) {
      throw new NotFoundError('Project not found', ERROR_CODES.PROJECT_NOT_FOUND);
    }

    // Cross-tenant access defense
    if (project.orgId !== orgId) {
      throw new ForbiddenError(
        'Access to project in another organization is forbidden',
        ERROR_CODES.CROSS_TENANT_ACCESS_DENIED
      );
    }

    // Aggregate task counts by status for project dashboard
    const taskStatusCounts = await db
      .select({
        status: tasks.status,
        count: count(),
      })
      .from(tasks)
      .where(and(eq(tasks.projectId, projectId), isNull(tasks.deletedAt)))
      .groupBy(tasks.status);

    const taskCounts: Record<TaskStatus, number> = {
      todo: 0,
      in_progress: 0,
      review: 0,
      done: 0,
    };

    taskStatusCounts.forEach((item) => {
      taskCounts[item.status as TaskStatus] = Number(item.count);
    });

    return {
      id: project.id,
      orgId: project.orgId,
      name: project.name,
      description: project.description,
      createdAt: project.createdAt.toISOString(),
      updatedAt: project.updatedAt.toISOString(),
      deletedAt: project.deletedAt ? project.deletedAt.toISOString() : null,
      taskCounts,
    };
  }

  /**
   * Update project
   */
  async updateProject(
    projectId: string,
    orgId: string,
    input: UpdateProjectInput
  ): Promise<Project> {
    // 1. Verify existence and tenant boundary
    await this.getProjectById(projectId, orgId);

    const [updated] = await db
      .update(projects)
      .set({
        ...(input.name ? { name: input.name } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        updatedAt: new Date(),
      })
      .where(and(eq(projects.id, projectId), eq(projects.orgId, orgId)))
      .returning();

    if (!updated) {
      throw new NotFoundError('Project not found', ERROR_CODES.PROJECT_NOT_FOUND);
    }

    return {
      id: updated.id,
      orgId: updated.orgId,
      name: updated.name,
      description: updated.description,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
      deletedAt: updated.deletedAt ? updated.deletedAt.toISOString() : null,
    };
  }

  /**
   * Soft Delete project (Admins only)
   */
  async deleteProject(projectId: string, orgId: string): Promise<void> {
    await this.getProjectById(projectId, orgId);

    // Soft delete project and cascade soft delete to all its tasks
    const now = new Date();
    await db.transaction(async (tx) => {
      await tx
        .update(projects)
        .set({ deletedAt: now, updatedAt: now })
        .where(and(eq(projects.id, projectId), eq(projects.orgId, orgId)));

      await tx
        .update(tasks)
        .set({ deletedAt: now, updatedAt: now })
        .where(and(eq(tasks.projectId, projectId), eq(tasks.orgId, orgId)));
    });
  }
}

export const projectsService = new ProjectsService();
