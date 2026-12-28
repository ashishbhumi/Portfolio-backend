import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { LeadsAdminController } from './leads-admin.controller';
import { LeadsAdminService } from './leads-admin.service';
import { LeadsController } from './leads.controller';
import { LeadsService } from './leads.service';
import { LeadsRepository } from './repositories/leads.repository';
import { Lead, LeadSchema } from './schemas/lead.schema';

@Module({
  imports: [MongooseModule.forFeature([{ name: Lead.name, schema: LeadSchema }])],
  controllers: [LeadsController, LeadsAdminController],
  providers: [LeadsService, LeadsAdminService, LeadsRepository],
  exports: [LeadsService, LeadsAdminService, LeadsRepository],
})
export class LeadsModule {}
