import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { CachePublic } from '@/common/decorators/cache-public.decorator';
import { Public } from '@/common/decorators/public.decorator';
import { ParseObjectIdPipe } from '@/common/pipes/parse-object-id.pipe';

import {
  CreateTestimonialDto,
  TestimonialQueryDto,
  UpdateTestimonialDto,
} from './dto/testimonial.dto';
import { TESTIMONIAL_SORT, TestimonialsService } from './testimonials.service';

@ApiTags('testimonials')
@Controller()
export class TestimonialsController {
  constructor(private readonly service: TestimonialsService) {}

  @Public()
  @CachePublic()
  @Get('testimonials')
  listPublic(@Query() q: TestimonialQueryDto) {
    return this.service.listPublic(q.featured);
  }

  @ApiBearerAuth()
  @Get('admin/testimonials')
  list() {
    return this.service.list({}, TESTIMONIAL_SORT);
  }

  @ApiBearerAuth()
  @Get('admin/testimonials/:id')
  get(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.get(id);
  }

  @ApiBearerAuth()
  @Post('admin/testimonials')
  create(@Body() dto: CreateTestimonialDto) {
    return this.service.create(dto);
  }

  @ApiBearerAuth()
  @Patch('admin/testimonials/:id')
  update(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: UpdateTestimonialDto) {
    return this.service.update(id, dto);
  }

  @ApiBearerAuth()
  @Delete('admin/testimonials/:id')
  remove(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.remove(id);
  }
}
