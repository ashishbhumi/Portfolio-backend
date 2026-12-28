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

import { FAQ_PAGES, type FaqPage } from '@/common/constants/enums';
import { Trim } from '@/common/decorators/transform.decorators';

export class CreateFaqDto {
  @ApiProperty() @Trim() @IsString() @IsNotEmpty() @MaxLength(200) question: string;
  @ApiProperty({ description: 'markdown' })
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(3000)
  answer: string;
  @ApiProperty({ enum: FAQ_PAGES }) @IsIn(FAQ_PAGES) page: FaqPage;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) order?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() published?: boolean;
}

export class UpdateFaqDto extends PartialType(CreateFaqDto) {}

export class FaqQueryDto {
  @ApiPropertyOptional({ enum: FAQ_PAGES }) @IsOptional() @IsIn(FAQ_PAGES) page?: FaqPage;
}
