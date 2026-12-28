import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { CachePublic } from '@/common/decorators/cache-public.decorator';
import { Public } from '@/common/decorators/public.decorator';
import { ParseObjectIdPipe } from '@/common/pipes/parse-object-id.pipe';

import { CreateShipLogDto, UpdateShipLogDto, ShipLogQueryDto } from './dto/ship-log.dto';
import { SHIP_LOG_SORT, ShipLogsService } from './ship-logs.service';

@ApiTags('ship-logs')
@Controller()
export class ShipLogsController {
  constructor(private readonly service: ShipLogsService) {}

  @Public()
  @CachePublic()
  @Get('ship-logs')
  listPublic(@Query() q: ShipLogQueryDto) {
    return this.service.list(
      { published: true, ...(q.tag && { tag: q.tag }) },
      SHIP_LOG_SORT,
      q.limit ?? 10,
    );
  }

  @ApiBearerAuth()
  @Get('admin/ship-logs')
  list() {
    return this.service.list({}, SHIP_LOG_SORT);
  }

  @ApiBearerAuth()
  @Get('admin/ship-logs/:id')
  get(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.get(id);
  }

  @ApiBearerAuth()
  @Post('admin/ship-logs')
  create(@Body() dto: CreateShipLogDto) {
    return this.service.create(dto);
  }

  @ApiBearerAuth()
  @Patch('admin/ship-logs/:id')
  update(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: UpdateShipLogDto) {
    return this.service.update(id, dto);
  }

  @ApiBearerAuth()
  @Delete('admin/ship-logs/:id')
  remove(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.remove(id);
  }
}
