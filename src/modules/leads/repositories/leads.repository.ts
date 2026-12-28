import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model, QueryFilter } from 'mongoose';

import { BaseRepository } from '@/common/repositories/base.repository';

import { Lead } from '../schemas/lead.schema';

@Injectable()
export class LeadsRepository extends BaseRepository<Lead> {
  protected readonly sortable = ['createdAt', 'score', 'status', 'contact.name'] as const;

  constructor(@InjectModel(Lead.name) model: Model<Lead>) {
    super(model);
  }

  /** The raw model, for aggregations that belong to this collection (counts, stats). */
  get collection(): Model<Lead> {
    return this.model;
  }

  newestByEmail(email: string) {
    return this.model
      .findOne({ 'contact.email': email.toLowerCase() } as QueryFilter<Lead>)
      .sort({ createdAt: -1 })
      .lean()
      .exec();
  }
}
