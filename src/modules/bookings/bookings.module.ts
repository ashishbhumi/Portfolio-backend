import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { CalSignatureGuard } from '@/common/guards/webhook-signature.guard';
import { LeadsModule } from '@/modules/leads/leads.module';

import { BookingsController } from './bookings.controller';
import { BookingsService } from './bookings.service';
import { Booking, BookingSchema } from './schemas/booking.schema';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Booking.name, schema: BookingSchema }]),
    LeadsModule,
  ],
  controllers: [BookingsController],
  providers: [BookingsService, CalSignatureGuard],
  exports: [BookingsService],
})
export class BookingsModule {}
