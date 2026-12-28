import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, Matches } from 'class-validator';

import { PaginationQueryDto } from '@/common/dto/pagination-query.dto';

export class QueryAuditLogsDto extends PaginationQueryDto {
  @ApiPropertyOptional({ example: 'leads' })
  @IsOptional()
  @Matches(/^[a-z0-9-]{1,40}$/)
  entity?: string;
}
