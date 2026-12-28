import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';

import { CrudService } from '@/common/content/crud.service';
import { ModelRepository } from '@/common/content/model.repository';

import { Plan } from './schemas/plan.schema';

export const PLAN_SORT = { order: 1, createdAt: 1 } as const;

@Injectable()
export class PlansService extends CrudService<Plan> {
  constructor(@InjectModel(Plan.name) model: Model<Plan>) {
    super(new ModelRepository(model, ['order', 'createdAt'], PLAN_SORT), 'Plan');
  }
}
