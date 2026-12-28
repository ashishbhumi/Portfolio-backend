import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { CachePublic } from '@/common/decorators/cache-public.decorator';
import { Public } from '@/common/decorators/public.decorator';
import { ParseObjectIdPipe } from '@/common/pipes/parse-object-id.pipe';

import { CreateServiceDto, UpdateServiceDto } from './dto/service.dto';
import { SERVICE_SORT, ServicesService } from './services.service';

@ApiTags('services')
@Controller()
export class ServicesController {
  constructor(private readonly service: ServicesService) {}

  @Public()
  @CachePublic()
  @Get('services')
  listPublic() {
    return this.service.list({ published: true }, SERVICE_SORT);
  }

  @ApiBearerAuth()
  @Get('admin/services')
  list() {
    return this.service.list({}, SERVICE_SORT);
  }

  @ApiBearerAuth()
  @Get('admin/services/:id')
  get(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.get(id);
  }

  @ApiBearerAuth()
  @Post('admin/services')
  create(@Body() dto: CreateServiceDto) {
    return this.service.create(dto);
  }

  @ApiBearerAuth()
  @Patch('admin/services/:id')
  update(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: UpdateServiceDto) {
    return this.service.update(id, dto);
  }

  @ApiBearerAuth()
  @Delete('admin/services/:id')
  remove(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.remove(id);
  }
}
