import { eq, desc } from 'drizzle-orm';
import { db } from '../../db/index.js';
import { comments, tasks, users } from '../../db/schema.js';
import { AppError, ForbiddenError, NotFoundError } from '../../middleware/error.middleware.js';
import { ERROR_CODES, CreateCommentInput, TaskComment } from '@taskflow/shared';
import { sanitizeHtmlText } from '../../lib/sanitizer.js';

export class CommentsService {
  private sanitizeContent(content: string): string {
    return sanitizeHtmlText(content) || '';
  }

  async addComment(
    taskId: string,
    orgId: string,
    userId: string,
    input: CreateCommentInput
  ): Promise<TaskComment> {
    const [task] = await db
      .select()
      .from(tasks)
      .where(eq(tasks.id, taskId));

    if (!task) {
      throw new NotFoundError('Task not found', ERROR_CODES.TASK_NOT_FOUND);
    }
    if (task.orgId !== orgId) {
      throw new ForbiddenError(
        'Access forbidden to task belonging to another organization',
        ERROR_CODES.CROSS_TENANT_ACCESS_DENIED
      );
    }

    const sanitized = this.sanitizeContent(input.content);

    const [comment] = await db
      .insert(comments)
      .values({
        taskId,
        userId,
        content: sanitized,
      })
      .returning();

    if (!comment) {
      throw new AppError('Failed to create comment', 500, ERROR_CODES.INTERNAL_SERVER_ERROR);
    }

    const [user] = await db
      .select({
        id: users.id,
        email: users.email,
        fullName: users.fullName,
      })
      .from(users)
      .where(eq(users.id, userId));

    return {
      id: comment.id,
      taskId: comment.taskId,
      userId: comment.userId,
      content: comment.content,
      createdAt: comment.createdAt.toISOString(),
      updatedAt: comment.updatedAt.toISOString(),
      user: user || undefined,
    };
  }

  async listComments(taskId: string, orgId: string): Promise<TaskComment[]> {
    const [task] = await db
      .select()
      .from(tasks)
      .where(eq(tasks.id, taskId));

    if (!task) {
      throw new NotFoundError('Task not found', ERROR_CODES.TASK_NOT_FOUND);
    }
    if (task.orgId !== orgId) {
      throw new ForbiddenError(
        'Access forbidden to task belonging to another organization',
        ERROR_CODES.CROSS_TENANT_ACCESS_DENIED
      );
    }

    const rows = await db
      .select({
        id: comments.id,
        taskId: comments.taskId,
        userId: comments.userId,
        content: comments.content,
        createdAt: comments.createdAt,
        updatedAt: comments.updatedAt,
        userEmail: users.email,
        userName: users.fullName,
      })
      .from(comments)
      .innerJoin(users, eq(comments.userId, users.id))
      .where(eq(comments.taskId, taskId))
      .orderBy(desc(comments.createdAt));

    return rows.map((r) => ({
      id: r.id,
      taskId: r.taskId,
      userId: r.userId,
      content: r.content,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
      user: {
        id: r.userId,
        email: r.userEmail,
        fullName: r.userName,
      },
    }));
  }
}

export const commentsService = new CommentsService();
