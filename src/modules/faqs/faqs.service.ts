import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';

import { CrudService } from '@/common/content/crud.service';
import { ModelRepository } from '@/common/content/model.repository';

import { Faq } from './schemas/faq.schema';

export const FAQ_SORT = { page: 1, order: 1, createdAt: 1 } as const;

@Injectable()
export class FaqsService extends CrudService<Faq> {
  constructor(@InjectModel(Faq.name) model: Model<Faq>) {
    super(new ModelRepository(model, ['order', 'page', 'createdAt'], FAQ_SORT), 'FAQ');
  }
}
