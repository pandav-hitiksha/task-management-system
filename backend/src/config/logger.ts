import pino from 'pino';
import { env } from './env.js';

export const logger = pino({
  level: env.isTest ? 'silent' : env.isProd ? 'info' : 'debug',
  transport:
    !env.isProd && !env.isTest
      ? { target: 'pino-pretty', options: { colorize: true, translateTime: 'SYS:HH:MM:ss' } }
      : undefined,
  // Redact sensitive fields from structured logs.
  redact: ['req.headers.authorization', 'req.headers.cookie', 'password', 'token'],
});
