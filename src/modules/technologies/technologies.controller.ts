import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { CachePublic } from '@/common/decorators/cache-public.decorator';
import { Public } from '@/common/decorators/public.decorator';
import { ParseObjectIdPipe } from '@/common/pipes/parse-object-id.pipe';

import { CreateTechnologyDto, UpdateTechnologyDto, TechnologyQueryDto } from './dto/technology.dto';
import { TECH_SORT, TechnologiesService } from './technologies.service';

@ApiTags('technologies')
@Controller()
export class TechnologiesController {
  constructor(private readonly service: TechnologiesService) {}

  @Public()
  @CachePublic()
  @Get('technologies')
  listPublic(@Query() q: TechnologyQueryDto) {
    return this.service.list(q.featured === undefined ? {} : { featured: q.featured }, TECH_SORT);
  }

  @ApiBearerAuth()
  @Get('admin/technologies')
  list() {
    return this.service.list({}, TECH_SORT);
  }

  @ApiBearerAuth()
  @Get('admin/technologies/:id')
  get(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.get(id);
  }

  @ApiBearerAuth()
  @Post('admin/technologies')
  create(@Body() dto: CreateTechnologyDto) {
    return this.service.create(dto);
  }

  @ApiBearerAuth()
  @Patch('admin/technologies/:id')
  update(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: UpdateTechnologyDto) {
    return this.service.update(id, dto);
  }

  @ApiBearerAuth()
  @Delete('admin/technologies/:id')
  remove(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.remove(id);
  }
}
