import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDate,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

import { URL_OPTS } from '@/common/content/content.dto';
import { SHIP_LOG_TAGS, type ShipLogTag } from '@/common/constants/enums';
import { Trim, TrimToNull } from '@/common/decorators/transform.decorators';

export class CreateShipLogDto {
  @ApiProperty({ example: '2026-11-14' }) @Type(() => Date) @IsDate() date: Date;
  @ApiProperty() @Trim() @IsString() @IsNotEmpty() @MaxLength(140) title: string;
  @ApiPropertyOptional() @IsOptional() @TrimToNull() @IsString() @MaxLength(30) version?:
    string | null;
  @ApiPropertyOptional() @IsOptional() @TrimToNull() @IsString() @MaxLength(500) note?:
    string | null;
  @ApiPropertyOptional({ enum: SHIP_LOG_TAGS }) @IsOptional() @IsIn(SHIP_LOG_TAGS) tag?: ShipLogTag;
  @ApiPropertyOptional() @IsOptional() @TrimToNull() @IsUrl(URL_OPTS) link?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() published?: boolean;
}

export class UpdateShipLogDto extends PartialType(CreateShipLogDto) {}

export class ShipLogQueryDto {
  @ApiPropertyOptional({ minimum: 1, maximum: 50, default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;

  @ApiPropertyOptional({ enum: SHIP_LOG_TAGS }) @IsOptional() @IsIn(SHIP_LOG_TAGS) tag?: ShipLogTag;
}
