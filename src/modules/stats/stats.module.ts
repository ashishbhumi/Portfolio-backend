import { Module } from '@nestjs/common';

import { BookingsModule } from '@/modules/bookings/bookings.module';
import { LeadsModule } from '@/modules/leads/leads.module';

import { StatsController } from './stats.controller';
import { StatsService } from './stats.service';

@Module({
  imports: [LeadsModule, BookingsModule],
  controllers: [StatsController],
  providers: [StatsService],
})
export class StatsModule {}
