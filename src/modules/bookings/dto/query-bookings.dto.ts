import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsMongoId, IsOptional } from 'class-validator';

import { QueryBoolean } from '@/common/decorators/transform.decorators';
import { PaginationQueryDto } from '@/common/dto/pagination-query.dto';

export class QueryBookingsDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'future and not cancelled, soonest first' })
  @IsOptional()
  @QueryBoolean()
  @IsBoolean()
  upcoming?: boolean;

  @ApiPropertyOptional() @IsOptional() @IsMongoId() leadId?: string;
}
