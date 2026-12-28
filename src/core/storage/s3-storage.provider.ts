import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

import {
  UPLOAD_URL_TTL_SECONDS,
  type StorageProvider,
  type UploadMimeType,
  type UploadTarget,
} from './storage.types';

export interface S3Options {
  bucket: string;
  region: string;
  endpoint: string;
  accessKey: string;
  secretKey: string;
  publicUrl: string;
}

/** Any S3-compatible store (AWS S3, Cloudflare R2, MinIO…). The browser PUTs straight to it. */
export class S3StorageProvider implements StorageProvider {
  readonly kind = 's3' as const;
  private readonly client: S3Client;

  constructor(private readonly opts: S3Options) {
    this.client = new S3Client({
      region: opts.region || 'auto',
      endpoint: opts.endpoint || undefined,
      forcePathStyle: Boolean(opts.endpoint),
      credentials:
        opts.accessKey && opts.secretKey
          ? { accessKeyId: opts.accessKey, secretAccessKey: opts.secretKey }
          : undefined,
    });
  }

  async createUpload({
    key,
    mimeType,
    size,
  }: {
    key: string;
    mimeType: UploadMimeType;
    size: number;
  }): Promise<UploadTarget> {
    // ContentLength is signed, so the PUT must carry exactly the declared size.
    const command = new PutObjectCommand({
      Bucket: this.opts.bucket,
      Key: key,
      ContentType: mimeType,
      ContentLength: size,
    });
    const uploadUrl = await getSignedUrl(this.client, command, {
      expiresIn: UPLOAD_URL_TTL_SECONDS,
    });
    return {
      uploadUrl,
      method: 'PUT',
      headers: { 'Content-Type': mimeType },
      publicUrl: this.publicUrl(key),
      key,
      expiresAt: new Date(Date.now() + UPLOAD_URL_TTL_SECONDS * 1000),
    };
  }

  publicUrl(key: string): string {
    const base =
      this.opts.publicUrl || `https://${this.opts.bucket}.s3.${this.opts.region}.amazonaws.com`;
    return `${base}/${key}`;
  }
}
