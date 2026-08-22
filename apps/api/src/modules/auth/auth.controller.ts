import { FastifyReply, FastifyRequest } from 'fastify';
import { authService } from './auth.service.js';
import {
  registerSchema,
  loginSchema,
  refreshTokenSchema,
  JwtPayload,
} from '@taskflow/shared';

export class AuthController {
  async register(request: FastifyRequest, reply: FastifyReply) {
    const validatedInput = registerSchema.parse(request.body);
    const signJwt = (payload: any, options?: any) => request.server.jwt.sign(payload, options);
    const result = await authService.register(validatedInput, signJwt);
    return reply.status(201).send(result);
  }

  async login(request: FastifyRequest, reply: FastifyReply) {
    const validatedInput = loginSchema.parse(request.body);
    const signJwt = (payload: any, options?: any) => request.server.jwt.sign(payload, options);
    const userAgent = request.headers['user-agent'] as string | undefined;
    const result = await authService.login(validatedInput, signJwt, userAgent);
    return reply.status(200).send(result);
  }

  async refresh(request: FastifyRequest, reply: FastifyReply) {
    const validatedInput = refreshTokenSchema.parse(request.body);
    const signJwt = (payload: any, options?: any) => request.server.jwt.sign(payload, options);
    const userAgent = request.headers['user-agent'] as string | undefined;
    const result = await authService.refresh(validatedInput.refreshToken, signJwt, userAgent);
    return reply.status(200).send(result);
  }

  async logout(request: FastifyRequest, reply: FastifyReply) {
    const validatedInput = refreshTokenSchema.parse(request.body);
    await authService.logout(validatedInput.refreshToken);
    return reply.status(200).send({ message: 'Logged out successfully' });
  }

  async logoutAll(request: FastifyRequest, reply: FastifyReply) {
    const user = request.user as JwtPayload;
    await authService.logoutAll(user.userId);
    return reply.status(200).send({ message: 'All active sessions invalidated across all devices' });
  }

  async getMe(request: FastifyRequest, reply: FastifyReply) {
    const user = request.user as JwtPayload;
    return reply.status(200).send({ user });
  }
}

export const authController = new AuthController();
