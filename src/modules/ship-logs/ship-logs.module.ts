import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { ShipLogsController } from './ship-logs.controller';
import { ShipLogsService } from './ship-logs.service';
import { ShipLog, ShipLogSchema } from './schemas/ship-log.schema';

@Module({
  imports: [MongooseModule.forFeature([{ name: ShipLog.name, schema: ShipLogSchema }])],
  controllers: [ShipLogsController],
  providers: [ShipLogsService],
  exports: [ShipLogsService],
})
export class ShipLogsModule {}
