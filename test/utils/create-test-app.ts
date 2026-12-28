import type { ModuleMetadata } from '@nestjs/common';
import { getConnectionToken } from '@nestjs/mongoose';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test, type TestingModuleBuilder } from '@nestjs/testing';
import type { Connection } from 'mongoose';

import { AppModule } from '@/app.module';
import { setupApp } from '@/app.setup';

export interface TestAppOptions {
  /** Extra modules/controllers just for this test file (e.g. a debug controller). */
  imports?: ModuleMetadata['imports'];
  /** Swap providers: (b) => b.overrideProvider(X).useValue(fake) */
  override?: (builder: TestingModuleBuilder) => TestingModuleBuilder;
}

/**
 * Builds the real app (same globals as production via setupApp) against
 * an in-memory MongoDB. One line per e2e file:
 *   const app = await createTestApp();
 */
export async function createTestApp(options: TestAppOptions = {}): Promise<NestExpressApplication> {
  let builder = Test.createTestingModule({ imports: [AppModule, ...(options.imports ?? [])] });
  if (options.override) builder = options.override(builder);
  const moduleRef = await builder.compile();

  const app = moduleRef.createNestApplication<NestExpressApplication>({
    rawBody: true,
    logger: false,
  });
  setupApp(app);
  await app.init();
  // Wait for index builds, so unique constraints hold from the first request.
  const connection = app.get<Connection>(getConnectionToken());
  await Promise.all(Object.values(connection.models).map((m) => m.init()));
  return app;
}

/** Empties every collection (keeps indexes), for test isolation inside a file. */
export async function clearDatabase(app: NestExpressApplication): Promise<void> {
  const connection = app.get<Connection>(getConnectionToken());
  await Promise.all(Object.values(connection.collections).map((c) => c.deleteMany({})));
}

export const API = '/api/v1';
