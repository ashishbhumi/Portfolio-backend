import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';

import { CrudService } from '@/common/content/crud.service';
import { ModelRepository } from '@/common/content/model.repository';
import { slugify } from '@/common/utils/slug';

import type { CreateLabProjectDto } from './dto/lab-project.dto';
import { LabProject } from './schemas/lab-project.schema';

export const LAB_SORT = { order: 1, createdAt: -1 } as const;

@Injectable()
export class LabProjectsService extends CrudService<LabProject> {
  constructor(@InjectModel(LabProject.name) model: Model<LabProject>) {
    super(
      new ModelRepository(model, ['order', 'createdAt', 'stars', 'year'], LAB_SORT),
      'Lab project',
    );
  }

  override create(data: CreateLabProjectDto) {
    return super.create({ ...data, slug: data.slug ?? slugify(data.name) });
  }
}
