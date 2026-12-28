import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { AdminsRepository } from './admins.repository';
import { Admin, AdminSchema } from './schemas/admin.schema';

@Module({
  imports: [MongooseModule.forFeature([{ name: Admin.name, schema: AdminSchema }])],
  providers: [AdminsRepository],
  exports: [AdminsRepository],
})
export class AdminsModule {}
