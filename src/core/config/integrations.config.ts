import { registerAs } from '@nestjs/config';

export const integrationsConfig = registerAs('integrations', () => ({
  turnstileSecret: process.env.TURNSTILE_SECRET ?? '',
  calWebhookSecret: process.env.CAL_WEBHOOK_SECRET ?? '',
  /** Local upload folder (dev, when BLOB_* is not set). */
  uploadsDir: process.env.UPLOADS_DIR ?? '.data/uploads',
  blob: {
    bucket: process.env.BLOB_BUCKET ?? '',
    region: process.env.BLOB_REGION ?? 'ap-south-1',
    endpoint: process.env.BLOB_ENDPOINT ?? '',
    accessKey: process.env.BLOB_ACCESS_KEY ?? '',
    secretKey: process.env.BLOB_SECRET_KEY ?? '',
    publicUrl: (process.env.BLOB_PUBLIC_URL ?? '').replace(/\/+$/, ''),
  },
}));
