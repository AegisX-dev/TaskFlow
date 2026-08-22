import { FastifyReply, FastifyRequest } from 'fastify';
import { AppError, ForbiddenError, UnauthorizedError } from './error.middleware.js';
import { ERROR_CODES, UserRole, JwtPayload } from '@taskflow/shared';

export async function authenticate(request: FastifyRequest, _reply: FastifyReply) {
  try {
    const decoded = await request.jwtVerify<JwtPayload>();
    if (!decoded || !decoded.userId || !decoded.orgId) {
      throw new UnauthorizedError('Malformed authentication token', ERROR_CODES.TOKEN_INVALID);
    }
    request.user = decoded;
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new UnauthorizedError('Invalid or expired authentication token', ERROR_CODES.TOKEN_INVALID);
  }
}

export function requireRole(allowedRoles: UserRole[]) {
  return async (request: FastifyRequest, _reply: FastifyReply) => {
    if (!request.user) {
      throw new UnauthorizedError();
    }
    const user = request.user as JwtPayload;
    if (!allowedRoles.includes(user.role)) {
      throw new ForbiddenError(
        `Action requires one of the following roles: ${allowedRoles.join(', ')}`,
        ERROR_CODES.FORBIDDEN
      );
    }
  };
}
