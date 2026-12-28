import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';

import { SLUG_PATTERN } from '@/common/content/content.dto';
import { Trim, TrimArray } from '@/common/decorators/transform.decorators';

export class CreateServiceDto {
  @ApiProperty({ example: 'websites' })
  @Trim()
  @Matches(SLUG_PATTERN, { message: 'Use lowercase letters, numbers and dashes' })
  slug: string;
  @ApiProperty() @Trim() @IsString() @IsNotEmpty() @MaxLength(80) title: string;
  @ApiPropertyOptional() @IsOptional() @Trim() @IsString() @MaxLength(160) tagline?: string;
  @ApiProperty() @Trim() @IsString() @IsNotEmpty() @MaxLength(600) summary: string;
  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @TrimArray()
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(200, { each: true })
  includes?: string[];
  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @TrimArray()
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(200, { each: true })
  deliverables?: string[];
  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @TrimArray()
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(200, { each: true })
  typicalProjects?: string[];

  @ApiPropertyOptional({ example: '3–6 weeks' })
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(40)
  timeline?: string;
  @ApiProperty({ description: 'paise', example: 4000000 }) @IsInt() @Min(0) fromPriceInr: number;
  @ApiProperty({ description: 'whole USD', example: 600 }) @IsInt() @Min(0) fromPriceUsd: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) order?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() published?: boolean;
}

export class UpdateServiceDto extends PartialType(CreateServiceDto) {}
