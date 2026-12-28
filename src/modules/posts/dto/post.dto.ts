import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  MaxLength,
} from 'class-validator';

import { SLUG_PATTERN, URL_OPTS } from '@/common/content/content.dto';
import { PUBLISH_STATUSES, type PublishStatus } from '@/common/constants/enums';
import { PaginationQueryDto } from '@/common/dto/pagination-query.dto';
import { Trim, TrimArray, TrimToNull } from '@/common/decorators/transform.decorators';

export class CreatePostDto {
  @ApiPropertyOptional({ description: 'defaults to slugify(title)' })
  @IsOptional()
  @Trim()
  @Matches(SLUG_PATTERN, { message: 'Use lowercase letters, numbers and dashes' })
  slug?: string;

  @ApiProperty() @Trim() @IsString() @IsNotEmpty() @MaxLength(140) title: string;
  @ApiPropertyOptional() @IsOptional() @Trim() @IsString() @MaxLength(300) dek?: string;
  @ApiPropertyOptional({ description: 'markdown' })
  @IsOptional()
  @IsString()
  @MaxLength(100_000)
  body?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @TrimArray()
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @MaxLength(30, { each: true })
  tags?: string[];

  @ApiPropertyOptional() @IsOptional() @TrimToNull() @IsUrl(URL_OPTS) cover?: string | null;
}

export class UpdatePostDto extends PartialType(CreatePostDto) {}

export class PublicPostsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional() @IsOptional() @Trim() @IsString() @MaxLength(30) tag?: string;
}

export class AdminPostsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: PUBLISH_STATUSES })
  @IsOptional()
  @IsIn(PUBLISH_STATUSES)
  status?: PublishStatus;
  @ApiPropertyOptional() @IsOptional() @Trim() @IsString() @MaxLength(100) q?: string;
  @ApiPropertyOptional() @IsOptional() @Trim() @IsString() @MaxLength(30) tag?: string;
}
