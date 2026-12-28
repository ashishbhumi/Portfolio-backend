import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Logger } from 'nestjs-pino';

import { setupSwagger } from '@/core/docs/swagger';

import { AppModule } from './app.module';
import { setupApp } from './app.setup';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
    // Keeps the raw request body for webhook signature checks.
    rawBody: true,
  });
  app.useLogger(app.get(Logger));

  setupApp(app);

  const config = app.get(ConfigService);
  if (!config.get<boolean>('app.isProd')) setupSwagger(app);

  const port = config.get<number>('app.port', 4000);
  await app.listen(port);
  app
    .get(Logger)
    .log(`API running on http://localhost:${port}/${config.get('app.prefix')}/v1`, 'Bootstrap');
}

void bootstrap();
