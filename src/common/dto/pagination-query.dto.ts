import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Matches, Max, Min } from 'class-validator';

export const MAX_PAGE_SIZE = 100;

export class PaginationQueryDto {
  @ApiPropertyOptional({ minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({ minimum: 1, maximum: MAX_PAGE_SIZE, default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_PAGE_SIZE)
  limit: number = 20;

  /** Field name, prefix with "-" for descending. e.g. -createdAt */
  @ApiPropertyOptional({ example: '-createdAt' })
  @IsOptional()
  @Matches(/^-?[A-Za-z][A-Za-z0-9_.]{0,40}$/, {
    message: 'sort must look like "field" or "-field"',
  })
  sort?: string;
}
