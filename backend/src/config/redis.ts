import { Redis } from 'ioredis';
import { env } from './env.js';
import { logger } from './logger.js';

let redisClient: Redis | null = null;

export function getRedisClient(): Redis {
  if (!redisClient) {
    redisClient = new Redis(env.REDIS_URL, {
      lazyConnect: true,
      maxRetriesPerRequest: 3,
      retryStrategy: (times) => Math.min(times * 200, 2000),
    });

    redisClient.on('error', (err) => {
      logger.error({ err }, 'Redis error');
    });
  }
  return redisClient;
}

export async function connectRedis(): Promise<void> {
  const client = getRedisClient();
  if (client.status === 'wait') {
    await client.connect();
  }
  await client.ping();
  logger.info('Redis connected');
}

export async function disconnectRedis(): Promise<void> {
  if (redisClient && redisClient.status !== 'end') {
    await redisClient.quit();
    logger.info('Redis disconnected');
  }
}

export function isRedisConnected(): boolean {
  return redisClient?.status === 'ready';
}
