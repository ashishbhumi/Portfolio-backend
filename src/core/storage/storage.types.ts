export const UPLOAD_MAX_BYTES = 10 * 1024 * 1024;
export const UPLOAD_URL_TTL_SECONDS = 5 * 60;

export const UPLOAD_MIME_TYPES = {
  'image/webp': 'webp',
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/avif': 'avif',
  'application/pdf': 'pdf',
} as const;
export type UploadMimeType = keyof typeof UPLOAD_MIME_TYPES;

export const UPLOAD_FOLDERS = ['projects', 'testimonials', 'avatars', 'posts', 'misc'] as const;
export type UploadFolder = (typeof UPLOAD_FOLDERS)[number];

export const isUploadMimeType = (m: string): m is UploadMimeType => m in UPLOAD_MIME_TYPES;

export interface UploadTarget {
  uploadUrl: string;
  method: 'PUT';
  headers: Record<string, string>;
  publicUrl: string;
  key: string;
  expiresAt: Date;
}

export interface StorageProvider {
  readonly kind: 'local' | 's3';
  createUpload(input: {
    key: string;
    mimeType: UploadMimeType;
    size: number;
  }): Promise<UploadTarget>;
  publicUrl(key: string): string;
}

export const STORAGE_PROVIDER = Symbol('STORAGE_PROVIDER');
