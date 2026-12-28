import { Inject, Injectable } from '@nestjs/common';
import { ulid } from 'ulid';

import { AppException } from '@/common/exceptions/app.exception';
import { ErrorCode } from '@/common/exceptions/error-codes';
import { slugify } from '@/common/utils/slug';

import {
  STORAGE_PROVIDER,
  UPLOAD_MAX_BYTES,
  UPLOAD_MIME_TYPES,
  isUploadMimeType,
  type StorageProvider,
  type UploadFolder,
  type UploadTarget,
} from './storage.types';

@Injectable()
export class StorageService {
  constructor(@Inject(STORAGE_PROVIDER) private readonly provider: StorageProvider) {}

  get kind() {
    return this.provider.kind;
  }

  /**
   * Returns a short-lived URL the browser PUTs the file to.
   * The key's extension comes from the MIME type, never from the user's file name.
   */
  getUploadUrl(input: {
    fileName: string;
    mimeType: string;
    size: number;
    folder: UploadFolder;
  }): Promise<UploadTarget> {
    if (!isUploadMimeType(input.mimeType)) {
      throw new AppException(
        ErrorCode.UNSUPPORTED_FILE,
        'Only WebP, PNG, JPEG, AVIF or PDF files can be uploaded',
        415,
        { mimeType: `Unsupported type ${input.mimeType}` },
      );
    }
    if (input.size > UPLOAD_MAX_BYTES) {
      throw AppException.validation('File is too large', { size: 'Maximum size is 10 MB' });
    }
    const base = slugify(input.fileName.replace(/\.[^.]+$/, '')).slice(0, 60) || 'file';
    const key = `${input.folder}/${ulid()}-${base}.${UPLOAD_MIME_TYPES[input.mimeType]}`;
    return this.provider.createUpload({ key, mimeType: input.mimeType, size: input.size });
  }
}
