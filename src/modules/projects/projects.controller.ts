import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { PublishDto, ReorderDto } from '@/common/content/content.dto';
import { CachePublic } from '@/common/decorators/cache-public.decorator';
import { Public } from '@/common/decorators/public.decorator';
import { ResponseMessage } from '@/common/decorators/response-message.decorator';
import { ParseObjectIdPipe } from '@/common/pipes/parse-object-id.pipe';

import {
  AdminProjectsQueryDto,
  CreateProjectDto,
  PublicProjectsQueryDto,
  UpdateProjectDto,
} from './dto/project.dto';
import { ProjectsService } from './projects.service';

@ApiTags('projects')
@Controller()
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  @Public()
  @CachePublic()
  @Get('projects')
  listPublic(@Query() q: PublicProjectsQueryDto) {
    return this.projects.listPublic(q);
  }

  @Public()
  @CachePublic()
  @Get('projects/:slug')
  detail(@Param('slug') slug: string) {
    return this.projects.detailBySlug(slug);
  }

  @ApiBearerAuth()
  @Get('admin/projects')
  list(@Query() q: AdminProjectsQueryDto) {
    return this.projects.listAdmin(q);
  }

  // Before ":id" so "reorder" is not parsed as an id.
  @ApiBearerAuth()
  @Patch('admin/projects/reorder')
  @ResponseMessage('Order saved')
  reorder(@Body() dto: ReorderDto) {
    return this.projects.reorder(dto.ids);
  }

  @ApiBearerAuth()
  @Get('admin/projects/:id')
  get(@Param('id', ParseObjectIdPipe) id: string) {
    return this.projects.get(id);
  }

  @ApiBearerAuth()
  @Post('admin/projects')
  @ResponseMessage('Project created')
  create(@Body() dto: CreateProjectDto) {
    return this.projects.create(dto);
  }

  @ApiBearerAuth()
  @Patch('admin/projects/:id')
  @ResponseMessage('Project saved')
  update(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: UpdateProjectDto) {
    return this.projects.update(id, dto);
  }

  @ApiBearerAuth()
  @Patch('admin/projects/:id/publish')
  publish(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: PublishDto) {
    return this.projects.publish(id, dto.published);
  }

  @ApiBearerAuth()
  @Delete('admin/projects/:id')
  @ResponseMessage('Project deleted')
  remove(@Param('id', ParseObjectIdPipe) id: string) {
    return this.projects.remove(id);
  }
}
