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
  Matches,
  MaxLength,
  Min,
} from 'class-validator';

import { SLUG_PATTERN } from '@/common/content/content.dto';
import { PLAN_PERIODS, type PlanPeriod } from '@/common/constants/enums';
import { Trim, TrimArray } from '@/common/decorators/transform.decorators';

export class CreatePlanDto {
  @ApiProperty({ example: 'mvp-sprint' })
  @Trim()
  @Matches(SLUG_PATTERN, { message: 'Use lowercase letters, numbers and dashes' })
  slug: string;
  @ApiProperty() @Trim() @IsString() @IsNotEmpty() @MaxLength(60) name: string;
  @ApiPropertyOptional() @IsOptional() @Trim() @IsString() @MaxLength(160) tagline?: string;
  @ApiProperty({ description: 'paise' }) @IsInt() @Min(0) priceInr: number;
  @ApiProperty({ description: 'whole USD' }) @IsInt() @Min(0) priceUsd: number;
  @ApiPropertyOptional({ enum: PLAN_PERIODS })
  @IsOptional()
  @IsIn(PLAN_PERIODS)
  period?: PlanPeriod;
  @ApiPropertyOptional({ example: 'from' })
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(20)
  pricePrefix?: string;
  @ApiPropertyOptional({ example: 'fixed · 4–8 weeks' })
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(60)
  priceNote?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @TrimArray()
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(200, { each: true })
  features?: string[];
  @ApiPropertyOptional() @IsOptional() @IsBoolean() highlighted?: boolean;
  @ApiPropertyOptional() @IsOptional() @Trim() @IsString() @MaxLength(40) ctaLabel?: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) order?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() published?: boolean;
}

export class UpdatePlanDto extends PartialType(CreatePlanDto) {}
