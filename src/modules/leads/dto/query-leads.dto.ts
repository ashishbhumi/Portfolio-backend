import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

import {
  BUDGET_TIERS,
  CURRENCIES,
  LEAD_SCORES,
  LEAD_STATUSES,
  PROJECT_TYPES,
  type BudgetTier,
  type Currency,
  type LeadScore,
  type LeadStatus,
  type ProjectType,
} from '@/common/constants/enums';
import { PaginationQueryDto } from '@/common/dto/pagination-query.dto';

export class QueryLeadsDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: LEAD_STATUSES })
  @IsOptional()
  @IsIn(LEAD_STATUSES)
  status?: LeadStatus;
  @ApiPropertyOptional({ enum: LEAD_SCORES }) @IsOptional() @IsIn(LEAD_SCORES) score?: LeadScore;
  @ApiPropertyOptional({ enum: BUDGET_TIERS }) @IsOptional() @IsIn(BUDGET_TIERS) tier?: BudgetTier;
  @ApiPropertyOptional({ enum: CURRENCIES }) @IsOptional() @IsIn(CURRENCIES) currency?: Currency;
  @ApiPropertyOptional({ enum: PROJECT_TYPES })
  @IsOptional()
  @IsIn(PROJECT_TYPES)
  type?: ProjectType;

  @ApiPropertyOptional({ description: 'true = only unread' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  )
  @IsBoolean()
  unread?: boolean;

  @ApiPropertyOptional({ description: 'Search name, email, company, message, reference' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  q?: string;
}
