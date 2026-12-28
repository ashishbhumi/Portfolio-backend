import { Injectable } from '@nestjs/common';

import { CrudService, type WithId } from '@/common/content/crud.service';
import type { WorkType } from '@/common/constants/enums';
import { AppException } from '@/common/exceptions/app.exception';
import type { Lean } from '@/common/repositories/base.repository';
import { slugify } from '@/common/utils/slug';
import { TestimonialsService } from '@/modules/testimonials/testimonials.service';

import type { AdminProjectsQueryDto, CreateProjectDto } from './dto/project.dto';
import { PROJECT_SORT, ProjectsRepository } from './repositories/projects.repository';
import type { Project } from './schemas/project.schema';

type ProjectResponse = WithId<Project>;
export type ProjectCard = Omit<ProjectResponse, 'sections' | 'seo' | 'testimonialId'>;

const PUBLISHED = { status: 'published' } as const;

@Injectable()
export class ProjectsService extends CrudService<Project> {
  constructor(
    protected override readonly repo: ProjectsRepository,
    private readonly testimonials: TestimonialsService,
  ) {
    super(repo, 'Project');
  }

  override create(dto: CreateProjectDto) {
    return super.create({ ...dto, slug: dto.slug ?? slugify(dto.title), status: 'draft' });
  }

  async listAdmin(q: AdminProjectsQueryDto) {
    const page = await this.repo.findForAdmin(q);
    return page.map((d) => this.toResponse(d));
  }

  async listPublic(filter: { type?: WorkType; featured?: boolean }): Promise<ProjectCard[]> {
    const docs = await this.repo.find(
      {
        ...PUBLISHED,
        ...(filter.type && { type: filter.type }),
        ...(filter.featured !== undefined && { featured: filter.featured }),
      },
      { sort: PROJECT_SORT, projection: { sections: 0, seo: 0, testimonialId: 0 } },
    );
    return docs.map((d) => this.toResponse(d) as ProjectCard);
  }

  async detailBySlug(slug: string) {
    const doc = await this.repo.findOne({ ...PUBLISHED, slug: slug.toLowerCase() });
    if (!doc) throw AppException.notFound('Project not found');
    const [testimonial, next] = await Promise.all([
      doc.testimonialId ? this.testimonials.findPublished(doc.testimonialId.toString()) : null,
      this.nextAfter(doc),
    ]);
    return { ...this.toResponse(doc), testimonial, next };
  }

  async publish(id: string, published: boolean) {
    const doc = await this.getDoc(id);
    return this.update(id, {
      status: published ? 'published' : 'draft',
      publishedAt: published ? (doc.publishedAt ?? new Date()) : null,
    });
  }

  async reorder(ids: string[]) {
    await this.repo.reorder(ids);
    return this.list({}, PROJECT_SORT);
  }

  /** Next published project by order, wrapping to the first. Null if it's the only one. */
  private async nextAfter(doc: Lean<Project>) {
    const all = await this.repo.find(PUBLISHED, {
      sort: PROJECT_SORT,
      projection: { slug: 1, title: 1, type: 1, cover: 1, accent: 1 },
    });
    if (all.length < 2) return null;
    const i = all.findIndex((p) => p._id.equals(doc._id));
    const n = all[(i + 1) % all.length];
    return {
      slug: n.slug,
      title: n.title,
      type: n.type,
      cover: n.cover ?? null,
      accent: n.accent ?? null,
    };
  }
}
