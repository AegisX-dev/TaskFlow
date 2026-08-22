import Fastify, { FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import compress from '@fastify/compress';
import rateLimit from '@fastify/rate-limit';
import jwt from '@fastify/jwt';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';

import { env } from './config/env.js';
import { redisClient } from './config/redis.js';
import { globalErrorHandler } from './middleware/error.middleware.js';
import { checkDbHealth } from './db/index.js';
import { checkRedisHealth } from './config/redis.js';

import { authRoutes } from './modules/auth/auth.routes.js';
import { orgsRoutes } from './modules/orgs/orgs.routes.js';
import { projectsRoutes } from './modules/projects/projects.routes.js';
import { tasksRoutes } from './modules/tasks/tasks.routes.js';
import { commentsRoutes } from './modules/comments/comments.routes.js';
import { jobsRoutes } from './modules/jobs/jobs.routes.js';

export async function buildApp(): Promise<FastifyInstance> {
  const fastify = Fastify({
    logger: env.NODE_ENV === 'test' ? false : true,
    bodyLimit: 1048576, // 1MB payload limit
  });

  // 1. Error Handler
  fastify.setErrorHandler(globalErrorHandler);

  // 2. Security Headers (Helmet)
  await fastify.register(helmet, {
    contentSecurityPolicy: false, // Allows Swagger UI to render correctly
  });

  // 3. CORS
  await fastify.register(cors, {
    origin: [env.FRONTEND_URL, 'http://localhost:3000', 'http://127.0.0.1:3000'],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  });

  // 4. Compression (Brotli + Gzip)
  await fastify.register(compress, {
    global: true,
    threshold: 1024,
  });

  // 5. Global Rate Limiting
  await fastify.register(rateLimit, {
    max: env.GLOBAL_RATE_LIMIT_MAX,
    timeWindow: env.GLOBAL_RATE_LIMIT_WINDOW_MS,
    redis: env.NODE_ENV === 'test' ? undefined : redisClient,
    nameSpace: 'rate-limit-global:',
  });

  // 6. JWT Plugin
  await fastify.register(jwt, {
    secret: env.JWT_SECRET,
  });

  // 7. OpenAPI / Swagger Documentation
  await fastify.register(swagger, {
    openapi: {
      info: {
        title: 'TaskFlow API Documentation',
        description: 'Multi-tenant project management REST API with role-based access control, BullMQ background jobs, and full-text search.',
        version: '1.0.0',
      },
      servers: [
        {
          url: env.API_BASE_URL,
          description: 'Development Server',
        },
      ],
      components: {
        securitySchemes: {
          bearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT',
          },
        },
      },
    },
  });

  await fastify.register(swaggerUi, {
    routePrefix: '/docs',
    uiConfig: {
      docExpansion: 'list',
      deepLinking: true,
    },
    staticCSP: true,
  });

  // 8. Health Check Endpoints
  fastify.get('/health', async (_request, reply) => {
    const isDbHealthy = await checkDbHealth();
    const isRedisHealthy = await checkRedisHealth();

    const isHealthy = isDbHealthy && isRedisHealthy;
    const statusCode = isHealthy ? 200 : 503;

    return reply.status(statusCode).send({
      status: isHealthy ? 'healthy' : 'unhealthy',
      timestamp: new Date().toISOString(),
      services: {
        database: isDbHealthy ? 'connected' : 'disconnected',
        redis: isRedisHealthy ? 'connected' : 'disconnected',
      },
    });
  });

  fastify.get('/', async (_request, reply) => {
    return reply.send({
      name: 'TaskFlow API',
      version: '1.0.0',
      docs: `${env.API_BASE_URL}/docs`,
      health: `${env.API_BASE_URL}/health`,
    });
  });

  // 9. API Module Routes
  await fastify.register(authRoutes, { prefix: '/auth' });
  await fastify.register(orgsRoutes, { prefix: '/orgs' });
  await fastify.register(projectsRoutes, { prefix: '/projects' });
  await fastify.register(tasksRoutes);
  await fastify.register(commentsRoutes);
  await fastify.register(jobsRoutes, { prefix: '/jobs' });

  return fastify;
}
