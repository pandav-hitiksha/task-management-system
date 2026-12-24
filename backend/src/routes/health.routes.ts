import { Router } from 'express';
import { isDatabaseConnected } from '../config/db.js';
import { isRedisConnected } from '../config/redis.js';
import type { HealthStatus } from '../types/api.types.js';
import { sendSuccess } from '../utils/response.js';

const router = Router();

router.get('/health', (_req, res) => {
  const payload: HealthStatus = {
    status: 'ok',
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  };
  sendSuccess(res, payload);
});

router.get('/ready', (_req, res) => {
  const dbReady = isDatabaseConnected();
  const redisReady = isRedisConnected();
  const allReady = dbReady && redisReady;
  const payload: HealthStatus = {
    status: allReady ? 'ok' : 'degraded',
    database: dbReady ? 'connected' : 'disconnected',
    redis: redisReady ? 'connected' : 'disconnected',
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  };
  sendSuccess(res, payload, allReady ? 200 : 503);
});

export const healthRouter = router;
