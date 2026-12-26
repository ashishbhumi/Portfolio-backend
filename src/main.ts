import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

import { DEFAULT_PORT } from '@/common/constants/app.constants';

import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);

  // Prefix, versioning, helmet and CORS are added in BE-1.4.
  const port = Number(process.env.PORT ?? DEFAULT_PORT);
  await app.listen(port);

  Logger.log(`API running on http://localhost:${port}`, 'Bootstrap');
}

void bootstrap();
