import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { CachePublic } from '@/common/decorators/cache-public.decorator';
import { Public } from '@/common/decorators/public.decorator';
import { ParseObjectIdPipe } from '@/common/pipes/parse-object-id.pipe';

import {
  CreateLabProjectDto,
  UpdateLabProjectDto,
  LabProjectQueryDto,
} from './dto/lab-project.dto';
import { LAB_SORT, LabProjectsService } from './lab-projects.service';

@ApiTags('lab-projects')
@Controller()
export class LabProjectsController {
  constructor(private readonly service: LabProjectsService) {}

  @Public()
  @CachePublic()
  @Get('lab-projects')
  listPublic(@Query() q: LabProjectQueryDto) {
    return this.service.list(
      { published: true, ...(q.tag && { tags: q.tag }), ...(q.status && { status: q.status }) },
      LAB_SORT,
    );
  }

  @ApiBearerAuth()
  @Get('admin/lab-projects')
  list() {
    return this.service.list({}, LAB_SORT);
  }

  @ApiBearerAuth()
  @Get('admin/lab-projects/:id')
  get(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.get(id);
  }

  @ApiBearerAuth()
  @Post('admin/lab-projects')
  create(@Body() dto: CreateLabProjectDto) {
    return this.service.create(dto);
  }

  @ApiBearerAuth()
  @Patch('admin/lab-projects/:id')
  update(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: UpdateLabProjectDto) {
    return this.service.update(id, dto);
  }

  @ApiBearerAuth()
  @Delete('admin/lab-projects/:id')
  remove(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.remove(id);
  }
}
