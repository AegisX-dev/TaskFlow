import { FastifyReply, FastifyRequest } from 'fastify';
import { commentsService } from './comments.service.js';
import { createCommentSchema, JwtPayload } from '@taskflow/shared';

export class CommentsController {
  async addComment(request: FastifyRequest, reply: FastifyReply) {
    const user = request.user as JwtPayload;
    const { id } = request.params as { id: string };
    const validatedInput = createCommentSchema.parse(request.body);
    const comment = await commentsService.addComment(
      id,
      user.orgId,
      user.userId,
      validatedInput
    );
    return reply.status(201).send(comment);
  }

  async listComments(request: FastifyRequest, reply: FastifyReply) {
    const user = request.user as JwtPayload;
    const { id } = request.params as { id: string };
    const commentsList = await commentsService.listComments(
      id,
      user.orgId
    );
    return reply.status(200).send({ data: commentsList });
  }
}

export const commentsController = new CommentsController();
