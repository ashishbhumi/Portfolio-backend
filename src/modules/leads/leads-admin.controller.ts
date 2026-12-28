import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { ResponseMessage } from '@/common/decorators/response-message.decorator';
import { Roles } from '@/common/decorators/roles.decorator';
import type { AuthUser } from '@/common/interfaces/request.interface';
import { ParseObjectIdPipe } from '@/common/pipes/parse-object-id.pipe';

import { QueryLeadsDto } from './dto/query-leads.dto';
import { AddLeadNoteDto, MarkLeadReadDto, UpdateLeadStatusDto } from './dto/update-lead.dto';
import { LeadsAdminService } from './leads-admin.service';

@ApiTags('admin / leads')
@ApiBearerAuth()
@Controller('admin/leads')
export class LeadsAdminController {
  constructor(private readonly leads: LeadsAdminService) {}

  @Get()
  list(@Query() query: QueryLeadsDto) {
    return this.leads.list(query);
  }

  // Declared before :id so "counts" isn't parsed as an id.
  @Get('counts')
  counts() {
    return this.leads.counts();
  }

  @Get(':id')
  detail(@Param('id', ParseObjectIdPipe) id: string) {
    return this.leads.detail(id, { markRead: true });
  }

  @Patch(':id/status')
  @ResponseMessage('Status updated')
  status(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateLeadStatusDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.leads.changeStatus(id, dto.status, user);
  }

  @Post(':id/notes')
  @ResponseMessage('Note added')
  note(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: AddLeadNoteDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.leads.addNote(id, dto.body, user);
  }

  @Patch(':id/read')
  read(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: MarkLeadReadDto) {
    return this.leads.markRead(id, dto.read);
  }

  @Delete(':id')
  @Roles('owner')
  @ResponseMessage('Lead deleted')
  async remove(@Param('id', ParseObjectIdPipe) id: string) {
    await this.leads.remove(id);
    return null;
  }
}
