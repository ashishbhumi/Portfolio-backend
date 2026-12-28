import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { appConfig } from './app.config';
import { authConfig } from './auth.config';
import { dbConfig } from './db.config';
import { validateEnv } from './env.validation';
import { integrationsConfig } from './integrations.config';
import { mailConfig } from './mail.config';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      // Real env vars win over .env, so tests and hosts can override anything.
      envFilePath: process.env.NODE_ENV === 'test' ? [] : ['.env'],
      load: [appConfig, dbConfig, authConfig, mailConfig, integrationsConfig],
      validate: validateEnv,
    }),
  ],
})
export class AppConfigModule {}
