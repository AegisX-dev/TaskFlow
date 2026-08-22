import { FastifyInstance } from 'fastify';
import { authController } from './auth.controller.js';
import { authenticate } from '../../middleware/auth.middleware.js';

export async function authRoutes(fastify: FastifyInstance) {
  // Rate limit config: 10 requests/minute per IP
  const authRateLimit = {
    max: 10,
    timeWindow: 60 * 1000,
  };

  fastify.post('/register', {
    config: { rateLimit: authRateLimit },
    schema: {
      tags: ['Authentication'],
      summary: 'Register a new user and organization',
      description: 'Creates user credentials with bcrypt (cost >= 12) and creates primary organization.',
    },
    handler: authController.register.bind(authController),
  });

  fastify.post('/login', {
    config: { rateLimit: authRateLimit },
    schema: {
      tags: ['Authentication'],
      summary: 'Authenticate user',
      description: 'Issues a 15-minute JWT access token and 7-day refresh token.',
    },
    handler: authController.login.bind(authController),
  });

  fastify.post('/refresh', {
    config: { rateLimit: authRateLimit },
    schema: {
      tags: ['Authentication'],
      summary: 'Rotate refresh token',
      description: 'Rotates refresh token and issues new JWT access token.',
    },
    handler: authController.refresh.bind(authController),
  });

  fastify.post('/logout', {
    config: { rateLimit: authRateLimit },
    schema: {
      tags: ['Authentication'],
      summary: 'Revoke single refresh token',
      description: 'Revokes the supplied refresh token.',
    },
    handler: authController.logout.bind(authController),
  });

  fastify.post('/logout-all', {
    preHandler: [authenticate],
    schema: {
      tags: ['Authentication'],
      summary: 'Revoke all sessions for user across all devices (Bonus)',
      security: [{ bearerAuth: [] }],
    },
    handler: authController.logoutAll.bind(authController),
  });

  fastify.get('/me', {
    preHandler: [authenticate],
    schema: {
      tags: ['Authentication'],
      summary: 'Get current authenticated user & organization context',
      security: [{ bearerAuth: [] }],
    },
    handler: authController.getMe.bind(authController),
  });
}
