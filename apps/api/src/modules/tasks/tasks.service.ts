import { eq, and, isNull, desc, count, gte, lte, sql, inArray } from 'drizzle-orm';
import { db } from '../../db/index.js';
import {
  tasks,
  projects,
  taskAssignments,
  users,
  orgMembers,
} from '../../db/schema.js';
import {
  AppError,
  ForbiddenError,
  NotFoundError,
} from '../../middleware/error.middleware.js';
import {
  ERROR_CODES,
  CreateTaskInput,
  UpdateTaskInput,
  BulkUpdateTaskStatusInput,
  PaginationQueryInput,
  OffsetPaginatedResponse,
  CursorPaginatedResponse,
  Task,
  TaskStatus,
} from '@taskflow/shared';
import { enqueueTaskAssignmentEmail } from '../jobs/jobs.queue.js';
import { sanitizeHtmlText } from '../../lib/sanitizer.js';

export class TasksService {
  /**
   * Helper to sanitize text fields to prevent stored XSS
   */
  private sanitizeText(input?: string | null): string | null {
    return sanitizeHtmlText(input);
  }

  /**
   * Create task within a project
   */
  async createTask(
    projectId: string,
    orgId: string,
    userId: string,
    input: CreateTaskInput
  ): Promise<Task> {
    // 1. Verify project belongs to tenant
    const [project] = await db
      .select()
      .from(projects)
      .where(and(eq(projects.id, projectId), isNull(projects.deletedAt)));

    if (!project) {
      throw new NotFoundError('Project not found', ERROR_CODES.PROJECT_NOT_FOUND);
    }

    if (project.orgId !== orgId) {
      throw new ForbiddenError(
        'Cannot create task in a project belonging to another organization',
        ERROR_CODES.CROSS_TENANT_ACCESS_DENIED
      );
    }

    // 2. Insert task
    const sanitizedDesc = this.sanitizeText(input.description);
    const dueDate = input.dueDate ? new Date(input.dueDate) : null;

    const [newTask] = await db
      .insert(tasks)
      .values({
        projectId,
        orgId,
        title: input.title,
        description: sanitizedDesc,
        status: input.status,
        priority: input.priority,
        dueDate,
      })
      .returning();

    if (!newTask) {
      throw new AppError('Failed to create task', 500, ERROR_CODES.INTERNAL_SERVER_ERROR);
    }

    // 3. Handle initial assignments if provided
    if (input.assignedUserIds && input.assignedUserIds.length > 0) {
      for (const assignedUserId of input.assignedUserIds) {
        await this.assignUser(newTask.id, orgId, userId, assignedUserId);
      }
    }

    return this.getTaskById(newTask.id, orgId);
  }

  /**
   * List tasks for a project with rich filters & pagination (Offset or Cursor)
   */
  async listTasks(
    projectId: string,
    orgId: string,
    query: PaginationQueryInput
  ): Promise<OffsetPaginatedResponse<Task> | CursorPaginatedResponse<Task>> {
    // 1. Verify project and tenant
    const [project] = await db
      .select()
      .from(projects)
      .where(and(eq(projects.id, projectId), isNull(projects.deletedAt)));

    if (!project) {
      throw new NotFoundError('Project not found', ERROR_CODES.PROJECT_NOT_FOUND);
    }
    if (project.orgId !== orgId) {
      throw new ForbiddenError(
        'Access to project in another organization is forbidden',
        ERROR_CODES.CROSS_TENANT_ACCESS_DENIED
      );
    }

    // 2. Build where conditions
    const conditions = [
      eq(tasks.projectId, projectId),
      eq(tasks.orgId, orgId),
      isNull(tasks.deletedAt),
    ];

    if (query.status) {
      conditions.push(eq(tasks.status, query.status));
    }
    if (query.priority) {
      conditions.push(eq(tasks.priority, query.priority));
    }
    if (query.dueDateStart) {
      conditions.push(gte(tasks.dueDate, new Date(query.dueDateStart)));
    }
    if (query.dueDateEnd) {
      conditions.push(lte(tasks.dueDate, new Date(query.dueDateEnd)));
    }

    // Cursor Pagination Mode
    if (query.cursor) {
      const cursorDate = new Date(Buffer.from(query.cursor, 'base64').toString('utf8'));
      conditions.push(lte(tasks.createdAt, cursorDate));

      const rows = await db
        .select()
        .from(tasks)
        .where(and(...conditions))
        .orderBy(desc(tasks.createdAt))
        .limit(query.limit + 1);

      const hasNext = rows.length > query.limit;
      const dataRows = hasNext ? rows.slice(0, query.limit) : rows;
      const lastRow = dataRows[dataRows.length - 1];
      const nextCursor =
        hasNext && lastRow
          ? Buffer.from(lastRow.createdAt.toISOString()).toString('base64')
          : null;

      const formatted = await this.populateTaskRelations(dataRows);
      return {
        data: formatted,
        next_cursor: nextCursor,
      };
    }

    // Offset Pagination Mode (Default)
    const offset = (query.page - 1) * query.limit;
    const rows = await db
      .select()
      .from(tasks)
      .where(and(...conditions))
      .orderBy(desc(tasks.createdAt))
      .limit(query.limit)
      .offset(offset);

    const countResult = await db
      .select({ totalCount: count() })
      .from(tasks)
      .where(and(...conditions));

    const totalCount = countResult[0]?.totalCount ?? 0;
    const formatted = await this.populateTaskRelations(rows);

    return {
      data: formatted,
      total: Number(totalCount),
      page: query.page,
      limit: query.limit,
    };
  }

  /**
   * Get single task with assignments & comments
   */
  async getTaskById(taskId: string, orgId: string): Promise<Task> {
    const [task] = await db
      .select()
      .from(tasks)
      .where(and(eq(tasks.id, taskId), isNull(tasks.deletedAt)));

    if (!task) {
      throw new NotFoundError('Task not found', ERROR_CODES.TASK_NOT_FOUND);
    }

    if (task.orgId !== orgId) {
      throw new ForbiddenError(
        'Access to task belonging to another organization is forbidden',
        ERROR_CODES.CROSS_TENANT_ACCESS_DENIED
      );
    }

    const [populated] = await this.populateTaskRelations([task]);
    if (!populated) {
      throw new NotFoundError('Task not found', ERROR_CODES.TASK_NOT_FOUND);
    }
    return populated;
  }

  /**
   * Update task details
   */
  async updateTask(taskId: string, orgId: string, input: UpdateTaskInput): Promise<Task> {
    await this.getTaskById(taskId, orgId);

    const updatePayload: Record<string, unknown> = {
      updatedAt: new Date(),
    };

    if (input.title) updatePayload.title = input.title;
    if (input.description !== undefined) {
      updatePayload.description = this.sanitizeText(input.description);
    }
    if (input.status) updatePayload.status = input.status;
    if (input.priority) updatePayload.priority = input.priority;
    if (input.dueDate !== undefined) {
      updatePayload.dueDate = input.dueDate ? new Date(input.dueDate) : null;
    }

    await db
      .update(tasks)
      .set(updatePayload)
      .where(and(eq(tasks.id, taskId), eq(tasks.orgId, orgId)));

    return this.getTaskById(taskId, orgId);
  }

  /**
   * Bulk Task Status Update (Bonus)
   */
  async bulkUpdateStatus(
    orgId: string,
    input: BulkUpdateTaskStatusInput
  ): Promise<{ updatedCount: number; taskIds: string[] }> {
    const result = await db
      .update(tasks)
      .set({
        status: input.status,
        updatedAt: new Date(),
      })
      .where(
        and(
          inArray(tasks.id, input.taskIds),
          eq(tasks.orgId, orgId),
          isNull(tasks.deletedAt)
        )
      )
      .returning({ id: tasks.id });

    return {
      updatedCount: result.length,
      taskIds: result.map((t) => t.id),
    };
  }

  /**
   * Soft Delete Task
   */
  async deleteTask(taskId: string, orgId: string): Promise<void> {
    await this.getTaskById(taskId, orgId);

    await db
      .update(tasks)
      .set({
        deletedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(and(eq(tasks.id, taskId), eq(tasks.orgId, orgId)));
  }

  /**
   * PostgreSQL Full-Text Search (Bonus)
   */
  async searchTasks(orgId: string, searchTerm: string): Promise<Task[]> {
    if (!searchTerm || searchTerm.trim().length === 0) {
      return [];
    }

    const formattedQuery = searchTerm
      .trim()
      .split(/\s+/)
      .map((w) => `${w}:*`)
      .join(' & ');

    const rows = await db
      .select()
      .from(tasks)
      .where(
        and(
          eq(tasks.orgId, orgId),
          isNull(tasks.deletedAt),
          sql`tasks.search_vector @@ to_tsquery('pg_catalog.english', ${formattedQuery})`
        )
      )
      .orderBy(
        sql`ts_rank(tasks.search_vector, to_tsquery('pg_catalog.english', ${formattedQuery})) DESC`
      )
      .limit(20);

    return this.populateTaskRelations(rows);
  }

  /**
   * Assign User to Task + Asynchronous Email Notification Enqueue
   */
  async assignUser(
    taskId: string,
    orgId: string,
    assignedByUserId: string,
    targetUserId: string,
    simulateJobFailure?: boolean
  ): Promise<{ assignmentId: string; jobId: string; deduplicated: boolean }> {
    // 1. Verify task belongs to organization
    const task = await this.getTaskById(taskId, orgId);

    // 2. Verify target user belongs to SAME organization
    const [membership] = await db
      .select({
        userId: users.id,
        email: users.email,
        fullName: users.fullName,
      })
      .from(orgMembers)
      .innerJoin(users, eq(orgMembers.userId, users.id))
      .where(and(eq(orgMembers.orgId, orgId), eq(orgMembers.userId, targetUserId)));

    if (!membership) {
      throw new AppError(
        'Assigned user must belong to the same organization as the task',
        400,
        ERROR_CODES.USER_NOT_IN_ORGANIZATION
      );
    }

    const [assigner] = await db
      .select({ fullName: users.fullName })
      .from(users)
      .where(eq(users.id, assignedByUserId));

    // 3. Persist assignment in DB
    let assignmentId: string;
    const [existing] = await db
      .select()
      .from(taskAssignments)
      .where(and(eq(taskAssignments.taskId, taskId), eq(taskAssignments.userId, targetUserId)));

    if (existing) {
      assignmentId = existing.id;
    } else {
      const [inserted] = await db
        .insert(taskAssignments)
        .values({
          taskId,
          userId: targetUserId,
          orgId,
        })
        .returning();

      if (!inserted) {
        throw new AppError('Failed to assign user', 500, ERROR_CODES.INTERNAL_SERVER_ERROR);
      }
      assignmentId = inserted.id;
    }

    // 4. Enqueue BullMQ Notification Job (Async, non-blocking)
    const { jobId, deduplicated } = await enqueueTaskAssignmentEmail(
      {
        taskId: task.id,
        taskTitle: task.title,
        userId: membership.userId,
        userEmail: membership.email,
        userName: membership.fullName,
        orgId,
        assignedByUserId,
        assignedByUserName: assigner?.fullName || 'TaskFlow Team',
        timestamp: new Date().toISOString(),
      },
      { simulateFailure: simulateJobFailure }
    );

    return {
      assignmentId,
      jobId,
      deduplicated,
    };
  }

  /**
   * Unassign user from task
   */
  async unassignUser(taskId: string, orgId: string, targetUserId: string): Promise<void> {
    await this.getTaskById(taskId, orgId);

    await db
      .delete(taskAssignments)
      .where(
        and(
          eq(taskAssignments.taskId, taskId),
          eq(taskAssignments.userId, targetUserId),
          eq(taskAssignments.orgId, orgId)
        )
      );
  }

  /**
   * Helper: Populate assignments and comments for tasks
   */
  private async populateTaskRelations(taskList: (typeof tasks.$inferSelect)[]): Promise<Task[]> {
    if (taskList.length === 0) return [];

    const taskIds = taskList.map((t) => t.id);

    const assignments = await db
      .select({
        id: taskAssignments.id,
        taskId: taskAssignments.taskId,
        userId: taskAssignments.userId,
        orgId: taskAssignments.orgId,
        assignedAt: taskAssignments.assignedAt,
        userEmail: users.email,
        userName: users.fullName,
      })
      .from(taskAssignments)
      .innerJoin(users, eq(taskAssignments.userId, users.id))
      .where(inArray(taskAssignments.taskId, taskIds));

    return taskList.map((t) => {
      const taskAssigns = assignments
        .filter((a) => a.taskId === t.id)
        .map((a) => ({
          id: a.id,
          taskId: a.taskId,
          userId: a.userId,
          orgId: a.orgId,
          assignedAt: a.assignedAt.toISOString(),
          user: {
            id: a.userId,
            email: a.userEmail,
            fullName: a.userName,
          },
        }));

      return {
        id: t.id,
        projectId: t.projectId,
        orgId: t.orgId,
        title: t.title,
        description: t.description,
        status: t.status as TaskStatus,
        priority: t.priority as any,
        dueDate: t.dueDate ? t.dueDate.toISOString() : null,
        deletedAt: t.deletedAt ? t.deletedAt.toISOString() : null,
        createdAt: t.createdAt.toISOString(),
        updatedAt: t.updatedAt.toISOString(),
        assignments: taskAssigns,
      };
    });
  }
}

export const tasksService = new TasksService();
