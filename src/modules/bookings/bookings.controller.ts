import { Body, Controller, Get, HttpCode, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiExcludeEndpoint, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';

import { Public } from '@/common/decorators/public.decorator';
import { SkipTransform } from '@/common/decorators/skip-transform.decorator';
import { CalSignatureGuard } from '@/common/guards/webhook-signature.guard';

import { BookingsService } from './bookings.service';
import type { CalWebhookBody } from './dto/cal-webhook.dto';
import { QueryBookingsDto } from './dto/query-bookings.dto';

@ApiTags('bookings')
@Controller()
export class BookingsController {
  constructor(private readonly bookings: BookingsService) {}

  /** Cal.com → us. Signed, so no login; retries are safe (upsert by uid). */
  @Public()
  @SkipThrottle()
  @SkipTransform()
  @UseGuards(CalSignatureGuard)
  @Post('webhooks/cal')
  @HttpCode(200)
  @ApiExcludeEndpoint()
  async calWebhook(@Body() body: CalWebhookBody) {
    const bookingId = await this.bookings.handleWebhook(body);
    return { ok: true, bookingId };
  }

  @ApiBearerAuth()
  @Get('admin/bookings')
  list(@Query() q: QueryBookingsDto) {
    return this.bookings.list(q);
  }
}
