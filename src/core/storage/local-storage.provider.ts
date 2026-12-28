import { createWriteStream } from 'node:fs';
import { mkdir, rename, rm } from 'node:fs/promises';
import { dirname, join, resolve, sep } from 'node:path';
import type { Readable } from 'node:stream';

import { hmacSha256, safeEqual } from '@/common/utils/hash';

import {
  UPLOAD_MAX_BYTES,
  UPLOAD_URL_TTL_SECONDS,
  type StorageProvider,
  type UploadMimeType,
  type UploadTarget,
} from './storage.types';

export const STATIC_PREFIX = '/static';

export interface LocalUploadClaims {
  key: string;
  mimeType: UploadMimeType;
  size: number;
  exp: number; // unix seconds
}

export class LocalUploadError extends Error {
  constructor(
    readonly reason: 'invalid' | 'expired' | 'type' | 'size' | 'content',
    message: string,
  ) {
    super(message);
  }
}

/** First bytes of each allowed type, so a renamed .exe can't be stored as an image. */
const MAGIC: Record<UploadMimeType, (b: Buffer) => boolean> = {
  'image/png': (b) =>
    b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  'image/jpeg': (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  'image/webp': (b) =>
    b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP',
  'image/avif': (b) =>
    b.toString('ascii', 4, 8) === 'ftyp' && /avi[fs]/.test(b.toString('ascii', 8, 12)),
  'application/pdf': (b) => b.toString('ascii', 0, 5) === '%PDF-',
};

/**
 * Dev storage: mimics a presigned PUT with an HMAC-signed, short-lived token.
 * The file lands in uploadsDir and is served at /static/<key>.
 */
export class LocalStorageProvider implements StorageProvider {
  readonly kind = 'local' as const;
  readonly root: string;

  constructor(
    uploadsDir: string,
    private readonly apiBaseUrl: string, // e.g. http://localhost:4000
    private readonly apiPath: string, // e.g. /api/v1
    private readonly secret: string,
  ) {
    this.root = resolve(uploadsDir);
  }

  createUpload({
    key,
    mimeType,
    size,
  }: {
    key: string;
    mimeType: UploadMimeType;
    size: number;
  }): Promise<UploadTarget> {
    const exp = Math.floor(Date.now() / 1000) + UPLOAD_URL_TTL_SECONDS;
    const token = this.sign({ key, mimeType, size, exp });
    return Promise.resolve({
      uploadUrl: `${this.apiBaseUrl}${this.apiPath}/uploads/local/${token}`,
      method: 'PUT',
      headers: { 'Content-Type': mimeType },
      publicUrl: this.publicUrl(key),
      key,
      expiresAt: new Date(exp * 1000),
    });
  }

  publicUrl(key: string): string {
    return `${this.apiBaseUrl}${STATIC_PREFIX}/${key}`;
  }

  sign(claims: LocalUploadClaims): string {
    const body = Buffer.from(JSON.stringify(claims)).toString('base64url');
    return `${body}.${hmacSha256(this.secret, body)}`;
  }

  verify(token: string): LocalUploadClaims {
    const [body, sig] = token.split('.');
    if (!body || !sig || !safeEqual(sig, hmacSha256(this.secret, body))) {
      throw new LocalUploadError('invalid', 'Upload link is not valid');
    }
    const claims = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as LocalUploadClaims;
    if (claims.exp < Date.now() / 1000)
      throw new LocalUploadError('expired', 'Upload link has expired');
    return claims;
  }

  /** Streams the request body to disk, enforcing the signed type and size. */
  async write(
    claims: LocalUploadClaims,
    contentType: string | undefined,
    body: Readable,
  ): Promise<number> {
    if ((contentType ?? '').split(';')[0].trim().toLowerCase() !== claims.mimeType) {
      throw new LocalUploadError('type', `Content-Type must be ${claims.mimeType}`);
    }
    const target = resolve(this.root, claims.key);
    if (!target.startsWith(this.root + sep)) throw new LocalUploadError('invalid', 'Bad key');
    await mkdir(dirname(target), { recursive: true });
    const tmp = join(dirname(target), `.${Date.now()}-${Math.random().toString(36).slice(2)}.part`);

    const limit = Math.min(claims.size, UPLOAD_MAX_BYTES);
    const declared = Number(
      (body as Readable & { headers?: Record<string, string> }).headers?.['content-length'],
    );
    if (declared > limit)
      throw new LocalUploadError('size', `File is larger than the declared ${limit} bytes`);
    let written = 0;
    let head = Buffer.alloc(0);
    try {
      await new Promise<void>((ok, fail) => {
        const out = createWriteStream(tmp);
        body.on('data', (chunk: Buffer) => {
          written += chunk.length;
          if (head.length < 16) head = Buffer.concat([head, chunk]).subarray(0, 16);
          if (written > limit) {
            // Stop writing but drain the rest so the client still gets the error response.
            body.unpipe(out);
            out.destroy();
            body.resume();
            fail(new LocalUploadError('size', `File is larger than the declared ${limit} bytes`));
          }
        });
        body.on('error', fail);
        out.on('error', fail);
        out.on('finish', ok);
        body.pipe(out);
      });
      if (written === 0) throw new LocalUploadError('size', 'Empty file');
      if (!MAGIC[claims.mimeType](head)) {
        throw new LocalUploadError('content', `File content is not ${claims.mimeType}`);
      }
      await rename(tmp, target);
      return written;
    } catch (err) {
      await rm(tmp, { force: true });
      throw err;
    }
  }
}
