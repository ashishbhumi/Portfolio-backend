import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  IsTimeZone,
  IsUrl,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';

import {
  AVAILABILITY_STATUSES,
  BUDGET_TIERS,
  type AvailabilityStatus,
  type BudgetTier,
} from '@/common/constants/enums';
import { Trim, TrimToNull } from '@/common/decorators/transform.decorators';

const URL_OPTS = { require_protocol: true, protocols: ['http', 'https'] };

class AvailabilityDto {
  @ApiPropertyOptional({ enum: AVAILABILITY_STATUSES })
  @IsOptional()
  @IsIn(AVAILABILITY_STATUSES)
  status?: AvailabilityStatus;
  @ApiPropertyOptional() @IsOptional() @TrimToNull() @IsString() @MaxLength(60) nextSlot?:
    string | null;
  @ApiPropertyOptional() @IsOptional() @TrimToNull() @IsString() @MaxLength(160) note?:
    string | null;
}

class ContactDto {
  @ApiPropertyOptional() @IsOptional() @Trim() @IsEmail() email?: string;
  @ApiPropertyOptional({ description: 'Digits with country code, e.g. 919876543210' })
  @IsOptional()
  @TrimToNull()
  @Matches(/^\d{8,15}$/, {
    message: 'WhatsApp number: digits with country code, e.g. 919876543210',
  })
  whatsapp?: string | null;
  @ApiPropertyOptional() @IsOptional() @TrimToNull() @IsString() @MaxLength(80) location?:
    string | null;
  @ApiPropertyOptional() @IsOptional() @IsTimeZone() timezone?: string;
}

class SocialsDto {
  @IsOptional() @TrimToNull() @IsUrl(URL_OPTS) github?: string | null;
  @IsOptional() @TrimToNull() @IsUrl(URL_OPTS) linkedin?: string | null;
  @IsOptional() @TrimToNull() @IsUrl(URL_OPTS) x?: string | null;
  @IsOptional() @TrimToNull() @IsUrl(URL_OPTS) dribbble?: string | null;
  @IsOptional() @TrimToNull() @IsUrl(URL_OPTS) youtube?: string | null;
}

class PriceBandDto {
  @IsIn(BUDGET_TIERS) tier: BudgetTier;
  @Trim() @IsString() @MaxLength(40) label: string;
}

class PriceBandsDto {
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => PriceBandDto)
  INR?: PriceBandDto[];
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => PriceBandDto)
  USD?: PriceBandDto[];
}

class SeoDto {
  @IsOptional() @Trim() @IsString() @MaxLength(70) title?: string;
  @IsOptional() @Trim() @IsString() @MaxLength(200) description?: string;
  @IsOptional() @TrimToNull() @IsUrl(URL_OPTS) ogImage?: string | null;
}

/** Any subset of sections; each section is merged field by field. */
export class UpdateSettingsDto {
  @ApiPropertyOptional({ type: AvailabilityDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => AvailabilityDto)
  availability?: AvailabilityDto;
  @ApiPropertyOptional({ type: ContactDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => ContactDto)
  contact?: ContactDto;
  @ApiPropertyOptional({ type: SocialsDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => SocialsDto)
  socials?: SocialsDto;
  @ApiPropertyOptional({ type: PriceBandsDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => PriceBandsDto)
  priceBands?: PriceBandsDto;
  @ApiPropertyOptional({ type: SeoDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => SeoDto)
  seo?: SeoDto;
}
