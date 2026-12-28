import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';

import { ModelRepository } from '@/common/content/model.repository';
import { escapeRegex } from '@/common/utils/regex';

import type { AdminProjectsQueryDto } from '../dto/project.dto';
import { Project } from '../schemas/project.schema';

export const PROJECT_SORT = { order: 1, createdAt: -1 } as const;

@Injectable()
export class ProjectsRepository extends ModelRepository<Project> {
  constructor(@InjectModel(Project.name) model: Model<Project>) {
    super(model, ['order', 'createdAt', 'year', 'title'], PROJECT_SORT);
  }

  findForAdmin(q: AdminProjectsQueryDto) {
    const filter: Record<string, unknown> = {};
    if (q.status) filter.status = q.status;
    if (q.type) filter.type = q.type;
    if (q.q) {
      const rx = { $regex: escapeRegex(q.q), $options: 'i' };
      filter.$or = [{ title: rx }, { client: rx }, { summary: rx }, { slug: rx }];
    }
    return this.findPaginated(filter, q);
  }
}
