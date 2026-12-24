import http from 'node:http';
import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { connectRedis, disconnectRedis } from './config/redis.js';
import { closeSocketServer, initSocketServer } from './realtime/socket.js';

async function bootstrap() {
  const app = createApp();
  const server = http.createServer(app);
  initSocketServer(server);

  try {
    await connectDatabase();
    await connectRedis();
  } catch (err) {
    logger.error({ err }, 'Failed to connect to required services on startup');
    process.exit(1);
  }

  server.listen(env.PORT, () => {
    logger.info(`Cadence API listening on http://localhost:${env.PORT}`);
  });

  const shutdown = async (signal: string) => {
    logger.info(`${signal} received, shutting down gracefully`);
    await closeSocketServer();
    server.close(async () => {
      await Promise.all([disconnectRedis(), disconnectDatabase()]);
      process.exit(0);
    });
    // Force exit if connections hang past grace period.
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

void bootstrap();
