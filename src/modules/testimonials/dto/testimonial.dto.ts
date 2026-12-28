import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsBoolean,
  IsInt,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

import { URL_OPTS } from '@/common/content/content.dto';
import { QueryBoolean, Trim, TrimToNull } from '@/common/decorators/transform.decorators';

export class CreateTestimonialDto {
  @ApiProperty() @Trim() @IsString() @IsNotEmpty() @MaxLength(1000) quote: string;
  @ApiProperty() @Trim() @IsString() @IsNotEmpty() @MaxLength(80) name: string;
  @ApiPropertyOptional() @IsOptional() @TrimToNull() @IsString() @MaxLength(80) role?:
    string | null;
  @ApiPropertyOptional() @IsOptional() @TrimToNull() @IsString() @MaxLength(80) company?:
    string | null;
  @ApiPropertyOptional() @IsOptional() @TrimToNull() @IsUrl(URL_OPTS) avatar?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsMongoId() projectId?: string | null;
  @ApiPropertyOptional({ minimum: 1, maximum: 5 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  rating?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() featured?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() published?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) order?: number;
}

export class UpdateTestimonialDto extends PartialType(CreateTestimonialDto) {}

export class TestimonialQueryDto {
  @ApiPropertyOptional() @IsOptional() @QueryBoolean() @IsBoolean() featured?: boolean;
}
