import { VersioningType } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import type { NestExpressApplication } from '@nestjs/platform-express';

import { LocalStorageProvider, STATIC_PREFIX } from '@/core/storage/local-storage.provider';
import { STORAGE_PROVIDER, type StorageProvider } from '@/core/storage/storage.types';
import { requestIdMiddleware } from '@/common/middlewares/request-id.middleware';
import { SanitizePipe } from '@/common/pipes/sanitize.pipe';
import { createValidationPipe } from '@/common/pipes/validation.pipe';

/**
 * Everything that must be identical in production and in tests.
 * main.ts and test/utils/create-test-app.ts both call this.
 *
 * Global guards, interceptors and filters are registered as APP_* providers
 * in AppModule, so they need no setup here.
 */
export function setupApp(app: NestExpressApplication): NestExpressApplication {
  const config = app.get(ConfigService);
  const prefix = config.get<string>('app.prefix', 'api');
  const corsOrigins = config.get<string[]>('app.corsOrigins', []);

  // Behind Render/Railway's proxy: trust one hop so req.ip (rate limits, IP hash) is the client.
  if (config.get<boolean>('app.isProd')) app.set('trust proxy', 1);

  // 1. Request id first: every later layer (logs, errors) can read req.id.
  app.use(requestIdMiddleware);

  // 2. Security + transport middlewares.
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(compression());
  app.use(cookieParser());
  // Small bodies only: this API never receives files directly (uploads go to storage).
  app.useBodyParser('json', { limit: '100kb' });
  app.useBodyParser('urlencoded', { extended: false, limit: '100kb' });

  app.enableCors({
    origin: (origin, cb) => {
      // Same-origin / server-to-server requests have no Origin header.
      if (!origin || corsOrigins.includes(origin)) return cb(null, true);
      return cb(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id'],
    exposedHeaders: ['X-Request-Id'],
    maxAge: 600,
  });

  // Dev uploads (no BLOB_*): serve stored files at /static/<key>.
  const storage = app.get<StorageProvider>(STORAGE_PROVIDER);
  if (storage instanceof LocalStorageProvider) {
    app.useStaticAssets(storage.root, {
      prefix: `${STATIC_PREFIX}/`,
      index: false,
      dotfiles: 'deny',
      maxAge: '7d',
      fallthrough: true,
    });
  }

  // 3. Routing: /api/v1/...
  app.setGlobalPrefix(prefix);
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });

  // 4. Strip Mongo-operator keys ($gt, a.b), then validate every body, query and param.
  app.useGlobalPipes(new SanitizePipe(), createValidationPipe());

  app.enableShutdownHooks();
  return app;
}
