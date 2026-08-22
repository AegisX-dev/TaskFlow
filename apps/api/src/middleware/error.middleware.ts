import { FastifyError, FastifyReply, FastifyRequest } from 'fastify';
import { ZodError } from 'zod';
import { ERROR_CODES } from '@taskflow/shared';

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details: Record<string, unknown> | Array<unknown>;

  constructor(
    message: string,
    statusCode: number = 400,
    code: string = ERROR_CODES.BAD_REQUEST,
    details: Record<string, unknown> | Array<unknown> = {}
  ) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Error.captureStackTrace(this, this.constructor);
  }
}

export class NotFoundError extends AppError {
  constructor(message: string = 'Resource not found', code: string = ERROR_CODES.TASK_NOT_FOUND) {
    super(message, 404, code);
  }
}

export class ForbiddenError extends AppError {
  constructor(
    message: string = 'Access forbidden to this resource',
    code: string = ERROR_CODES.FORBIDDEN
  ) {
    super(message, 403, code);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message: string = 'Authentication required', code: string = ERROR_CODES.UNAUTHORIZED) {
    super(message, 401, code);
  }
}

export function globalErrorHandler(
  error: FastifyError | Error,
  request: FastifyRequest,
  reply: FastifyReply
) {
  // 1. Handle custom AppError
  if (error instanceof AppError) {
    return reply.status(error.statusCode).send({
      error: error.message,
      code: error.code,
      details: error.details,
    });
  }

  // 2. Handle Zod validation errors
  if (error instanceof ZodError) {
    return reply.status(400).send({
      error: 'Validation failed',
      code: ERROR_CODES.VALIDATION_ERROR,
      details: error.flatten().fieldErrors,
    });
  }

  // 3. Handle Fastify Rate Limit Error
  const fastifyErr = error as FastifyError;
  if (fastifyErr.statusCode === 429) {
    return reply.status(429).send({
      error: 'Rate limit exceeded. Please try again later.',
      code: ERROR_CODES.RATE_LIMIT_EXCEEDED,
      details: {
        retryAfter: reply.getHeader('retry-after') || 60,
      },
    });
  }

  // 4. Handle Fastify JWT errors
  if (fastifyErr.code === 'FST_JWT_NO_AUTHORIZATION_IN_HEADER' || fastifyErr.code === 'FST_JWT_AUTHORIZATION_TOKEN_INVALID') {
    return reply.status(401).send({
      error: 'Invalid or missing authentication token',
      code: ERROR_CODES.TOKEN_INVALID,
      details: {},
    });
  }
  if (fastifyErr.code === 'FST_JWT_AUTHORIZATION_TOKEN_EXPIRED') {
    return reply.status(401).send({
      error: 'Authentication token expired',
      code: ERROR_CODES.TOKEN_EXPIRED,
      details: {},
    });
  }

  // 5. Unhandled / Internal Server Error
  request.log.error(error);
  return reply.status(500).send({
    error: 'Internal server error',
    code: ERROR_CODES.INTERNAL_SERVER_ERROR,
    details: process.env.NODE_ENV === 'development' ? { message: error.message } : {},
  });
}
