import { Body, Controller, HttpCode, Inject, Param, Post, Put, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';

import { Public } from '@/common/decorators/public.decorator';
import { ResponseMessage } from '@/common/decorators/response-message.decorator';
import { AppException } from '@/common/exceptions/app.exception';
import { ErrorCode } from '@/common/exceptions/error-codes';
import { LocalStorageProvider, LocalUploadError } from '@/core/storage/local-storage.provider';
import { StorageService } from '@/core/storage/storage.service';
import { STORAGE_PROVIDER, type StorageProvider } from '@/core/storage/storage.types';

import { CreateUploadDto } from './dto/create-upload.dto';

@ApiTags('uploads')
@Controller()
export class UploadsController {
  constructor(
    private readonly storage: StorageService,
    @Inject(STORAGE_PROVIDER) private readonly provider: StorageProvider,
  ) {}

  @ApiBearerAuth()
  @Post('admin/uploads')
  create(@Body() dto: CreateUploadDto) {
    return this.storage.getUploadUrl({ ...dto, folder: dto.folder ?? 'misc' });
  }

  /** Dev only: the local stand-in for a presigned PUT. The signed token is the auth. */
  @Public()
  @Put('uploads/local/:token')
  @HttpCode(200)
  @ResponseMessage('File uploaded')
  async putLocal(@Param('token') token: string, @Req() req: Request) {
    if (!(this.provider instanceof LocalStorageProvider)) {
      throw AppException.notFound('Route not found');
    }
    try {
      const claims = this.provider.verify(token);
      const size = await this.provider.write(claims, req.headers['content-type'], req);
      return { key: claims.key, publicUrl: this.provider.publicUrl(claims.key), size };
    } catch (err) {
      if (!(err instanceof LocalUploadError)) throw err;
      switch (err.reason) {
        case 'invalid':
        case 'expired':
          throw new AppException(ErrorCode.INVALID_SIGNATURE, err.message, 403);
        case 'size':
          throw new AppException(ErrorCode.PAYLOAD_TOO_LARGE, err.message, 413);
        default:
          throw new AppException(ErrorCode.UNSUPPORTED_FILE, err.message, 415);
      }
    }
  }
}
