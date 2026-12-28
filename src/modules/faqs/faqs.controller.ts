import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { CachePublic } from '@/common/decorators/cache-public.decorator';
import { Public } from '@/common/decorators/public.decorator';
import { ParseObjectIdPipe } from '@/common/pipes/parse-object-id.pipe';

import { CreateFaqDto, UpdateFaqDto, FaqQueryDto } from './dto/faq.dto';
import { FAQ_SORT, FaqsService } from './faqs.service';

@ApiTags('faqs')
@Controller()
export class FaqsController {
  constructor(private readonly service: FaqsService) {}

  @Public()
  @CachePublic()
  @Get('faqs')
  listPublic(@Query() q: FaqQueryDto) {
    return this.service.list({ published: true, ...(q.page && { page: q.page }) }, FAQ_SORT);
  }

  @ApiBearerAuth()
  @Get('admin/faqs')
  list(@Query() q: FaqQueryDto) {
    return this.service.list(q.page ? { page: q.page } : {}, FAQ_SORT);
  }

  @ApiBearerAuth()
  @Get('admin/faqs/:id')
  get(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.get(id);
  }

  @ApiBearerAuth()
  @Post('admin/faqs')
  create(@Body() dto: CreateFaqDto) {
    return this.service.create(dto);
  }

  @ApiBearerAuth()
  @Patch('admin/faqs/:id')
  update(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: UpdateFaqDto) {
    return this.service.update(id, dto);
  }

  @ApiBearerAuth()
  @Delete('admin/faqs/:id')
  remove(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.remove(id);
  }
}
