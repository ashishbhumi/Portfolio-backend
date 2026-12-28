import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { NextFunction, Request, Response } from 'express';

import { safeEqual } from '@/common/utils/hash';

export interface SwaggerOptions {
  isProd: boolean;
  user: string;
  password: string;
}

/**
 * Interactive API docs at /docs (JSON at /docs-json).
 * Development: open. Production: only when SWAGGER_USER and SWAGGER_PASSWORD are set,
 * behind HTTP basic auth. Returns whether docs were mounted.
 */
export function setupSwagger(app: NestExpressApplication, opts: SwaggerOptions): boolean {
  const protect = Boolean(opts.user && opts.password);
  if (opts.isProd && !protect) return false;

  if (protect) {
    const expected = `Basic ${Buffer.from(`${opts.user}:${opts.password}`).toString('base64')}`;
    app.use(['/docs', '/docs-json'], (req: Request, res: Response, next: NextFunction) => {
      if (safeEqual(req.headers.authorization ?? '', expected)) return next();
      res.setHeader('WWW-Authenticate', 'Basic realm="API docs"');
      res.status(401).send('Authentication required');
    });
  }

  const config = new DocumentBuilder()
    .setTitle('yourname.dev API')
    .setDescription(
      'Public site + admin API. Every response uses the standard envelope (see README and API.md).',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .addCookieAuth('rt')
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document, {
    jsonDocumentUrl: 'docs-json',
    swaggerOptions: { persistAuthorization: true },
  });
  return true;
}
