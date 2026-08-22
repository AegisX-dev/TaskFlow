import { Redis } from 'ioredis';
import { env } from './env.js';

export const redisConnection = {
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
  password: env.REDIS_PASSWORD || undefined,
  maxRetriesPerRequest: null, // Required by BullMQ
  enableReadyCheck: false,
};

export const redisClient = new Redis(redisConnection);

redisClient.on('error', (err) => {
  console.error('Redis client error:', err.message);
});

export async function checkRedisHealth(): Promise<boolean> {
  try {
    const ping = await redisClient.ping();
    return ping === 'PONG';
  } catch (error) {
    console.error('Redis health check failed:', error);
    return false;
  }
}

export async function closeRedis(): Promise<void> {
  await redisClient.quit();
}
