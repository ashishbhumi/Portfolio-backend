import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

import { HEX_COLOR, SLUG_PATTERN, URL_OPTS } from '@/common/content/content.dto';
import {
  PUBLISH_STATUSES,
  WORK_TYPES,
  type PublishStatus,
  type WorkType,
} from '@/common/constants/enums';
import { PaginationQueryDto } from '@/common/dto/pagination-query.dto';
import {
  QueryBoolean,
  Trim,
  TrimArray,
  TrimToNull,
} from '@/common/decorators/transform.decorators';

class MetricDto {
  @ApiProperty({ example: '38%' }) @Trim() @IsString() @IsNotEmpty() @MaxLength(20) value: string;
  @ApiProperty({ example: 'faster dispatch' })
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  label: string;
}

class SectionsDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(20000) problem?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(20000) approach?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(20000) build?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(20000) results?: string;
}

class SeoDto {
  @ApiPropertyOptional() @IsOptional() @TrimToNull() @IsString() @MaxLength(70) title?:
    string | null;
  @ApiPropertyOptional() @IsOptional() @TrimToNull() @IsString() @MaxLength(200) description?:
    string | null;
}

export class CreateProjectDto {
  @ApiPropertyOptional({ description: 'defaults to slugify(title)' })
  @IsOptional()
  @Trim()
  @Matches(SLUG_PATTERN, { message: 'Use lowercase letters, numbers and dashes' })
  slug?: string;

  @ApiProperty() @Trim() @IsString() @IsNotEmpty() @MaxLength(120) title: string;
  @ApiPropertyOptional() @IsOptional() @Trim() @IsString() @MaxLength(80) client?: string;
  @ApiProperty({ enum: WORK_TYPES }) @IsIn(WORK_TYPES) type: WorkType;
  @ApiProperty({ example: 2026 }) @IsInt() @Min(2000) @Max(2100) year: number;
  @ApiProperty() @Trim() @IsString() @IsNotEmpty() @MaxLength(300) summary: string;
  @ApiPropertyOptional() @IsOptional() @TrimToNull() @IsString() @MaxLength(80) role?:
    string | null;
  @ApiPropertyOptional() @IsOptional() @TrimToNull() @IsString() @MaxLength(40) duration?:
    string | null;
  @ApiPropertyOptional() @IsOptional() @TrimToNull() @IsUrl(URL_OPTS) liveUrl?: string | null;
  @ApiPropertyOptional() @IsOptional() @TrimToNull() @IsUrl(URL_OPTS) cover?: string | null;
  @ApiPropertyOptional() @IsOptional() @TrimToNull() @IsString() @MaxLength(200) coverAlt?:
    string | null;
  @ApiPropertyOptional({ example: '#dc4430' })
  @IsOptional()
  @TrimToNull()
  @Matches(HEX_COLOR, { message: 'Use a hex colour like #dc4430' })
  accent?: string | null;

  @ApiPropertyOptional({ type: [MetricDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(8)
  @ValidateNested({ each: true })
  @Type(() => MetricDto)
  metrics?: MetricDto[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @TrimArray()
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(40, { each: true })
  stack?: string[];

  @ApiPropertyOptional({ type: SectionsDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => SectionsDto)
  sections?: SectionsDto;
  @ApiPropertyOptional() @IsOptional() @IsMongoId() testimonialId?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() featured?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) order?: number;
  @ApiPropertyOptional({ type: SeoDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => SeoDto)
  seo?: SeoDto;
}

export class UpdateProjectDto extends PartialType(CreateProjectDto) {}

export class PublicProjectsQueryDto {
  @ApiPropertyOptional({ enum: WORK_TYPES }) @IsOptional() @IsIn(WORK_TYPES) type?: WorkType;
  @ApiPropertyOptional() @IsOptional() @QueryBoolean() @IsBoolean() featured?: boolean;
}

export class AdminProjectsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: PUBLISH_STATUSES })
  @IsOptional()
  @IsIn(PUBLISH_STATUSES)
  status?: PublishStatus;
  @ApiPropertyOptional({ enum: WORK_TYPES }) @IsOptional() @IsIn(WORK_TYPES) type?: WorkType;
  @ApiPropertyOptional() @IsOptional() @Trim() @IsString() @MaxLength(100) q?: string;
}
