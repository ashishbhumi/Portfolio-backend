import { Body, Controller, HttpCode, HttpStatus, Post, Req, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';

import { Public } from '@/common/decorators/public.decorator';
import { ResponseMessage } from '@/common/decorators/response-message.decorator';
import { TurnstileGuard } from '@/common/guards/turnstile.guard';
import type { AppRequest } from '@/common/interfaces/request.interface';
import { fakeReference } from '@/common/utils/reference-id';

import { CreateLeadDto } from './dto/create-lead.dto';
import { LeadsService } from './leads.service';

@ApiTags('leads')
@Controller('leads')
export class LeadsController {
  constructor(private readonly leads: LeadsService) {}

  @Post()
  @Public()
  @UseGuards(TurnstileGuard)
  @Throttle({ default: { limit: 5, ttl: 60 * 60 * 1000 } })
  @HttpCode(HttpStatus.CREATED)
  @ResponseMessage('Lead created')
  @ApiOperation({ summary: 'Submit the "Start a project" form' })
  async create(@Body() dto: CreateLeadDto, @Req() req: AppRequest): Promise<{ reference: string }> {
    // Honeypot filled: look successful, save nothing. Bots learn nothing.
    if (dto.website_url && dto.website_url.trim() !== '') return { reference: fakeReference() };
    return this.leads.create(dto, { ip: req.ip, userAgent: req.header('user-agent') });
  }
}
