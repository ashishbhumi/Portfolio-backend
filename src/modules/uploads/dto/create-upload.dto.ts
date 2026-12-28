import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

import { Trim } from '@/common/decorators/transform.decorators';
import { UPLOAD_FOLDERS, UPLOAD_MAX_BYTES, type UploadFolder } from '@/core/storage/storage.types';

export class CreateUploadDto {
  @ApiProperty({ example: 'cover.webp' })
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  fileName: string;

  @ApiProperty({ example: 'image/webp', description: 'webp, png, jpeg, avif or pdf; others → 415' })
  @Trim()
  @IsString()
  @MaxLength(100)
  mimeType: string;

  @ApiProperty({ example: 482113, maximum: UPLOAD_MAX_BYTES })
  @IsInt()
  @Min(1)
  @Max(UPLOAD_MAX_BYTES, { message: 'Maximum size is 10 MB' })
  size: number;

  @ApiPropertyOptional({ enum: UPLOAD_FOLDERS, default: 'misc' })
  @IsOptional()
  @IsIn(UPLOAD_FOLDERS)
  folder?: UploadFolder;
}
