import { Body, Controller, Get, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { CachePublic } from '@/common/decorators/cache-public.decorator';
import { Public } from '@/common/decorators/public.decorator';
import { ResponseMessage } from '@/common/decorators/response-message.decorator';
import { Roles } from '@/common/decorators/roles.decorator';

import { UpdateSettingsDto } from './dto/update-settings.dto';
import { SettingsService } from './settings.service';

@ApiTags('settings')
@Controller()
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}

  @Public()
  @CachePublic()
  @Get('settings/public')
  getPublic() {
    return this.settings.get();
  }

  @ApiBearerAuth()
  @Get('admin/settings')
  getAdmin() {
    return this.settings.get();
  }

  @ApiBearerAuth()
  @Roles('owner')
  @Patch('admin/settings')
  @ResponseMessage('Settings saved')
  update(@Body() dto: UpdateSettingsDto) {
    return this.settings.update(dto);
  }
}
