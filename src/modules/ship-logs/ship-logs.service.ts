import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';

import { CrudService } from '@/common/content/crud.service';
import { ModelRepository } from '@/common/content/model.repository';

import { ShipLog } from './schemas/ship-log.schema';

export const SHIP_LOG_SORT = { date: -1, createdAt: -1 } as const;

@Injectable()
export class ShipLogsService extends CrudService<ShipLog> {
  constructor(@InjectModel(ShipLog.name) model: Model<ShipLog>) {
    super(new ModelRepository(model, ['date', 'createdAt'], SHIP_LOG_SORT), 'Ship log');
  }
}
