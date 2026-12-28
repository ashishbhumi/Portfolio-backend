import type { IncomingMessage } from 'node:http';

import { Module } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { LoggerModule as PinoLoggerModule } from 'nestjs-pino';

import { appConfig } from '@/core/config';

@Module({
  imports: [
    PinoLoggerModule.forRootAsync({
      inject: [appConfig.KEY],
      useFactory: (app: ConfigType<typeof appConfig>) => ({
        pinoHttp: {
          level: app.isTest ? 'silent' : app.isProd ? 'info' : 'debug',
          transport:
            app.isProd || app.isTest
              ? undefined
              : { target: 'pino-pretty', options: { singleLine: true } },
          // The id comes from requestIdMiddleware (runs first, see app.setup.ts).
          genReqId: (req: IncomingMessage & { id?: string }) => req.id ?? 'unknown',
          customProps: () => ({ context: 'HTTP' }),
          autoLogging: { ignore: (req: IncomingMessage) => req.url?.includes('/health') ?? false },
          serializers: {
            req: (req: { id: string; method: string; url: string }) => ({
              id: req.id,
              method: req.method,
              url: req.url,
            }),
            res: (res: { statusCode: number }) => ({ statusCode: res.statusCode }),
          },
          redact: {
            paths: [
              'req.headers.authorization',
              'req.headers.cookie',
              'res.headers["set-cookie"]',
              '*.password',
              '*.email',
              '*.token',
            ],
            censor: '[redacted]',
          },
        },
      }),
    }),
  ],
})
export class LoggerModule {}
