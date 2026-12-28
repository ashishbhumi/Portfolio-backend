import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';

import { CrudService } from '@/common/content/crud.service';
import { ModelRepository } from '@/common/content/model.repository';

import { Testimonial } from './schemas/testimonial.schema';

export const TESTIMONIAL_SORT = { order: 1, createdAt: -1 } as const;

@Injectable()
export class TestimonialsService extends CrudService<Testimonial> {
  constructor(@InjectModel(Testimonial.name) model: Model<Testimonial>) {
    super(new ModelRepository(model, ['order', 'createdAt'], TESTIMONIAL_SORT), 'Testimonial');
  }

  listPublic(featured?: boolean) {
    return this.list(
      { published: true, ...(featured !== undefined && { featured }) },
      TESTIMONIAL_SORT,
    );
  }

  /** Used by project detail; null when missing or unpublished. */
  async findPublished(id: string) {
    const doc = await this.repo.findOne({ _id: id, published: true });
    return doc ? this.toResponse(doc) : null;
  }
}
