import { config } from 'dotenv';
import { resolve } from 'path';
import { z } from 'zod';

// Load .env from project root or current dir
config({ path: resolve(process.cwd(), '../../.env') });
config({ path: resolve(process.cwd(), '.env') });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(4000),
  HOST: z.string().default('0.0.0.0'),
  API_BASE_URL: z.string().default('http://localhost:4000'),
  FRONTEND_URL: z.string().default('http://localhost:3000'),

  DATABASE_URL: z.string().url().default('postgresql://postgres:postgres@localhost:5432/taskflow_db'),
  TEST_DATABASE_URL: z.string().url().optional(),

  REDIS_HOST: z.string().default('localhost'),
  REDIS_PORT: z.coerce.number().default(6379),
  REDIS_PASSWORD: z.string().optional(),

  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters long'),
  JWT_ACCESS_TTL: z.string().default('15m'),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().default(7),

  BCRYPT_SALT_ROUNDS: z.coerce.number().min(12).default(12),

  WORKER_CONCURRENCY: z.coerce.number().default(5),
  EMAIL_RATE_LIMIT_MAX: z.coerce.number().default(50),
  EMAIL_RATE_LIMIT_DURATION_MS: z.coerce.number().default(60000),

  AUTH_RATE_LIMIT_MAX: z.coerce.number().default(10),
  AUTH_RATE_LIMIT_WINDOW_MS: z.coerce.number().default(60000),
  GLOBAL_RATE_LIMIT_MAX: z.coerce.number().default(100),
  GLOBAL_RATE_LIMIT_WINDOW_MS: z.coerce.number().default(60000),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error('❌ Invalid environment variables:', JSON.stringify(parsedEnv.error.format(), null, 2));
  process.exit(1);
}

export const env = parsedEnv.data;
export type Env = z.infer<typeof envSchema>;
