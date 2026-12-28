import { Global, Logger, Module } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';

import { appConfig } from '@/core/config/app.config';
import { authConfig } from '@/core/config/auth.config';
import { integrationsConfig } from '@/core/config/integrations.config';
import { hmacSha256 } from '@/common/utils/hash';

import { LocalStorageProvider } from './local-storage.provider';
import { S3StorageProvider } from './s3-storage.provider';
import { StorageService } from './storage.service';
import { STORAGE_PROVIDER, type StorageProvider } from './storage.types';

/** S3-compatible storage when BLOB_BUCKET is set, otherwise local disk (dev). */
@Global()
@Module({
  providers: [
    {
      provide: STORAGE_PROVIDER,
      inject: [appConfig.KEY, authConfig.KEY, integrationsConfig.KEY],
      useFactory: (
        app: ConfigType<typeof appConfig>,
        auth: ConfigType<typeof authConfig>,
        integrations: ConfigType<typeof integrationsConfig>,
      ): StorageProvider => {
        const logger = new Logger('Storage');
        if (integrations.blob.bucket) {
          logger.log(`Uploads go to bucket "${integrations.blob.bucket}"`);
          return new S3StorageProvider(integrations.blob);
        }
        if (app.isProd) logger.warn('BLOB_BUCKET is not set: uploads are stored on local disk');
        else if (!app.isTest)
          logger.warn(`BLOB_* not set: uploads are stored in ${integrations.uploadsDir}`);
        return new LocalStorageProvider(
          integrations.uploadsDir,
          app.publicUrl,
          `/${app.prefix}/v1`,
          hmacSha256(auth.accessSecret, 'local-uploads'),
        );
      },
    },
    StorageService,
  ],
  exports: [STORAGE_PROVIDER, StorageService],
})
export class StorageModule {}
