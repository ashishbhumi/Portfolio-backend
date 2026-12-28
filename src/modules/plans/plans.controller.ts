import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { CachePublic } from '@/common/decorators/cache-public.decorator';
import { Public } from '@/common/decorators/public.decorator';
import { ParseObjectIdPipe } from '@/common/pipes/parse-object-id.pipe';

import { CreatePlanDto, UpdatePlanDto } from './dto/plan.dto';
import { PLAN_SORT, PlansService } from './plans.service';

@ApiTags('plans')
@Controller()
export class PlansController {
  constructor(private readonly service: PlansService) {}

  @Public()
  @CachePublic()
  @Get('plans')
  listPublic() {
    return this.service.list({ published: true }, PLAN_SORT);
  }

  @ApiBearerAuth()
  @Get('admin/plans')
  list() {
    return this.service.list({}, PLAN_SORT);
  }

  @ApiBearerAuth()
  @Get('admin/plans/:id')
  get(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.get(id);
  }

  @ApiBearerAuth()
  @Post('admin/plans')
  create(@Body() dto: CreatePlanDto) {
    return this.service.create(dto);
  }

  @ApiBearerAuth()
  @Patch('admin/plans/:id')
  update(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: UpdatePlanDto) {
    return this.service.update(id, dto);
  }

  @ApiBearerAuth()
  @Delete('admin/plans/:id')
  remove(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.remove(id);
  }
}
