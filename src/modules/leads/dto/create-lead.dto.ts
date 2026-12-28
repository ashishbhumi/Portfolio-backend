import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsTimeZone,
  Matches,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';

import {
  BUDGET_TIERS,
  CURRENCIES,
  PROJECT_TYPES,
  type BudgetTier,
  type Currency,
  type ProjectType,
} from '@/common/constants/enums';

/** Trims strings; turns "" into undefined so optional fields stay optional. */
const Trim = () =>
  Transform(({ value }: { value: unknown }) => {
    if (typeof value !== 'string') return value;
    const v = value.trim();
    return v === '' ? undefined : v;
  });

export class BudgetDto {
  @ApiProperty({ enum: BUDGET_TIERS }) @IsIn(BUDGET_TIERS) tier: BudgetTier;
  @ApiProperty({ enum: CURRENCIES }) @IsIn(CURRENCIES) currency: Currency;
}

export class BriefDto {
  @ApiProperty({ enum: PROJECT_TYPES, isArray: true, example: ['saas'] })
  @IsArray()
  @ArrayMinSize(1, { message: 'Pick at least one thing you need' })
  @ArrayMaxSize(PROJECT_TYPES.length)
  @ArrayUnique()
  @IsIn(PROJECT_TYPES, { each: true })
  projectTypes: ProjectType[];

  @ApiProperty({ type: BudgetDto })
  @ValidateNested()
  @Type(() => BudgetDto)
  budget: BudgetDto;

  @ApiPropertyOptional({ maxLength: 2000 })
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(2000)
  message?: string;

  @ApiPropertyOptional() @IsOptional() @Trim() @IsString() @MaxLength(100) stage?: string;
  @ApiPropertyOptional() @IsOptional() @Trim() @IsString() @MaxLength(100) timeline?: string;
}

export class ContactDto {
  @ApiProperty({ example: 'Riya Sharma' })
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Please tell us your name' })
  @MinLength(2, { message: 'Name looks too short' })
  @MaxLength(100)
  name: string;

  @ApiProperty({ example: 'riya@acme.in' })
  @Trim()
  @IsEmail({}, { message: 'That email doesn’t look right' })
  @MaxLength(254)
  email: string;

  @ApiPropertyOptional({ example: '+919876543210' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.replace(/[\s()-]/g, '') || undefined : value,
  )
  @Matches(/^\+[1-9]\d{6,14}$/, { message: 'Use the international format, e.g. +91 98765 43210' })
  phone?: string;

  @ApiPropertyOptional() @IsOptional() @Trim() @IsString() @MaxLength(120) company?: string;

  @ApiPropertyOptional({ example: 'Asia/Kolkata' })
  @IsOptional()
  @Trim()
  @IsTimeZone()
  timezone?: string;
}

export class SourceDto {
  @ApiPropertyOptional() @IsOptional() @Trim() @IsString() @MaxLength(300) utmSource?: string;
  @ApiPropertyOptional() @IsOptional() @Trim() @IsString() @MaxLength(300) utmMedium?: string;
  @ApiPropertyOptional() @IsOptional() @Trim() @IsString() @MaxLength(300) utmCampaign?: string;
  @ApiPropertyOptional() @IsOptional() @Trim() @IsString() @MaxLength(300) referrer?: string;
  @ApiPropertyOptional() @IsOptional() @Trim() @IsString() @MaxLength(300) landingPage?: string;
}

export class CreateLeadDto {
  @ApiProperty({ type: BriefDto }) @ValidateNested() @Type(() => BriefDto) brief: BriefDto;
  @ApiProperty({ type: ContactDto }) @ValidateNested() @Type(() => ContactDto) contact: ContactDto;

  @ApiPropertyOptional({ type: SourceDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => SourceDto)
  source?: SourceDto;

  @ApiPropertyOptional({ description: 'Cloudflare Turnstile token (required in production)' })
  @IsOptional()
  @IsString()
  @MaxLength(4096)
  turnstileToken?: string;

  /** Honeypot. Humans never see this field. */
  @ApiPropertyOptional({ description: 'Honeypot: leave empty' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  website_url?: string;
}
