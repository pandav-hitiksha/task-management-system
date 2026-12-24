import path from 'node:path';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { ErrorCode } from './constants/enums.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFoundHandler } from './middleware/notFound.js';
import { payloadEncryptionMiddleware } from './middleware/payloadEncryption.js';
import { requestIdMiddleware } from './middleware/requestId.js';
import { healthRouter } from './routes/health.routes.js';
import { apiRouter } from './routes/index.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(requestIdMiddleware);
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || env.clientOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(cookieParser());

  if (!env.isTest) {
    app.use(
      pinoHttp({
        logger,
        genReqId: (req) => (req as express.Request).requestId,
        autoLogging: { ignore: (req) => req.url === '/health' },
      }),
    );
  }

  app.use(
    '/api',
    rateLimit({
      // 300 req/min tolerates multi-tab live sync and shared Vercel proxy IPs.
      windowMs: 60 * 1000,
      max: 300,
      standardHeaders: true,
      legacyHeaders: false,
      message: {
        success: false,
        error: {
          code: ErrorCode.RATE_LIMITED,
          message: 'Too many requests. Please slow down and try again.',
          requestId: 'rate_limit',
        },
      },
    }),
  );

  app.use(
    '/uploads',
    express.static(path.resolve(env.UPLOAD_DIR), {
      index: false,
      maxAge: '7d',
      immutable: true,
    }),
  );
  app.use(healthRouter);
  app.use('/api/v1', payloadEncryptionMiddleware, apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
