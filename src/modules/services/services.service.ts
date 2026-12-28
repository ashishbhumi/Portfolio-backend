import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';

import { CrudService } from '@/common/content/crud.service';
import { ModelRepository } from '@/common/content/model.repository';

import { Service } from './schemas/service.schema';

export const SERVICE_SORT = { order: 1, createdAt: 1 } as const;

@Injectable()
export class ServicesService extends CrudService<Service> {
  constructor(@InjectModel(Service.name) model: Model<Service>) {
    super(new ModelRepository(model, ['order', 'createdAt'], SERVICE_SORT), 'Service');
  }
}
