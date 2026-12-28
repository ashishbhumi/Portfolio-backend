import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

import { TECH_CATEGORIES, type TechCategory } from '@/common/constants/enums';
import { QueryBoolean, Trim } from '@/common/decorators/transform.decorators';

export class CreateTechnologyDto {
  @ApiProperty() @Trim() @IsString() @IsNotEmpty() @MaxLength(60) name: string;
  @ApiProperty({ enum: TECH_CATEGORIES }) @IsIn(TECH_CATEGORIES) category: TechCategory;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() featured?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) order?: number;
}

export class UpdateTechnologyDto extends PartialType(CreateTechnologyDto) {}

export class TechnologyQueryDto {
  @ApiPropertyOptional() @IsOptional() @QueryBoolean() @IsBoolean() featured?: boolean;
}
