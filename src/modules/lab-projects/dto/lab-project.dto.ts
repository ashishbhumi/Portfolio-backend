import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

import { SLUG_PATTERN, URL_OPTS } from '@/common/content/content.dto';
import { LAB_STATUSES, type LabStatus } from '@/common/constants/enums';
import { Trim, TrimArray, TrimToNull } from '@/common/decorators/transform.decorators';

export class CreateLabProjectDto {
  @ApiPropertyOptional({ description: 'defaults to slugify(name)' })
  @IsOptional()
  @Trim()
  @Matches(SLUG_PATTERN, { message: 'Use lowercase letters, numbers and dashes' })
  slug?: string;
  @ApiProperty() @Trim() @IsString() @IsNotEmpty() @MaxLength(80) name: string;
  @ApiProperty() @Trim() @IsString() @IsNotEmpty() @MaxLength(600) description: string;
  @ApiPropertyOptional() @IsOptional() @TrimToNull() @IsUrl(URL_OPTS) repoUrl?: string | null;
  @ApiPropertyOptional() @IsOptional() @TrimToNull() @IsUrl(URL_OPTS) liveUrl?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) stars?: number;
  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @TrimArray()
  @IsArray()
  @ArrayMaxSize(12)
  @IsString({ each: true })
  @MaxLength(30, { each: true })
  tags?: string[];
  @ApiPropertyOptional({ enum: LAB_STATUSES }) @IsOptional() @IsIn(LAB_STATUSES) status?: LabStatus;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(2000) @Max(2100) year?: number | null;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) order?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() published?: boolean;
}

export class UpdateLabProjectDto extends PartialType(CreateLabProjectDto) {}

export class LabProjectQueryDto {
  @ApiPropertyOptional() @IsOptional() @Trim() @IsString() @MaxLength(30) tag?: string;
  @ApiPropertyOptional({ enum: LAB_STATUSES }) @IsOptional() @IsIn(LAB_STATUSES) status?: LabStatus;
}
