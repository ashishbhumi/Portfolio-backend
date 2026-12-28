import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Logger } from 'nestjs-pino';

import { setupSwagger } from '@/core/docs/swagger';

import { AppModule } from './app.module';
import { setupApp } from './app.setup';

/** Longest we wait for in-flight requests on SIGTERM before exiting anyway. */
const SHUTDOWN_GRACE_MS = 10_000;

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
    // Keeps the raw request body for webhook signature checks.
    rawBody: true,
  });
  const logger = app.get(Logger);
  app.useLogger(logger);

  setupApp(app);

  const config = app.get(ConfigService);
  const docs = setupSwagger(app, {
    isProd: config.get<boolean>('app.isProd', false),
    user: config.get<string>('app.swaggerUser', ''),
    password: config.get<string>('app.swaggerPassword', ''),
  });

  // Graceful shutdown: enableShutdownHooks (in setupApp) makes SIGTERM close the HTTP server
  // (in-flight requests finish) and then Mongo. This timer is the safety net if that hangs.
  for (const signal of ['SIGTERM', 'SIGINT'] as const) {
    process.once(signal, () => {
      logger.log(`${signal} received: finishing in-flight requests`, 'Bootstrap');
      setTimeout(() => process.exit(1), SHUTDOWN_GRACE_MS).unref();
    });
  }

  const port = config.get<number>('app.port', 4000);
  await app.listen(port);
  const base = `http://localhost:${port}/${config.get('app.prefix')}/v1`;
  logger.log(
    `API running on ${base}${docs ? ` · docs at http://localhost:${port}/docs` : ''}`,
    'Bootstrap',
  );
}

void bootstrap();
