import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';

import { CrudService } from '@/common/content/crud.service';
import { ModelRepository } from '@/common/content/model.repository';

import { Technology } from './schemas/technology.schema';

export const TECH_SORT = { category: 1, order: 1, name: 1 } as const;

@Injectable()
export class TechnologiesService extends CrudService<Technology> {
  constructor(@InjectModel(Technology.name) model: Model<Technology>) {
    super(new ModelRepository(model, ['order', 'category', 'name'], TECH_SORT), 'Technology');
  }
}
