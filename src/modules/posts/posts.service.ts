import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';

import { CrudService, type WithId } from '@/common/content/crud.service';
import { ModelRepository } from '@/common/content/model.repository';
import { AppException } from '@/common/exceptions/app.exception';
import type { Paginated } from '@/common/interfaces/paginated.interface';
import { escapeRegex } from '@/common/utils/regex';
import { slugify } from '@/common/utils/slug';

import type {
  AdminPostsQueryDto,
  CreatePostDto,
  PublicPostsQueryDto,
  UpdatePostDto,
} from './dto/post.dto';
import { readMinutes } from './read-minutes.util';
import { Post } from './schemas/post.schema';

export type PostCard = Omit<WithId<Post>, 'body'>;

const SORT = { publishedAt: -1, createdAt: -1 } as const;
const PUBLISHED = { status: 'published' } as const;
const RELATED_LIMIT = 3;

@Injectable()
export class PostsService extends CrudService<Post> {
  constructor(@InjectModel(Post.name) model: Model<Post>) {
    super(new ModelRepository(model, ['publishedAt', 'createdAt', 'title'], SORT), 'Post');
  }

  override create(dto: CreatePostDto) {
    return super.create({
      ...dto,
      slug: dto.slug ?? slugify(dto.title),
      readMinutes: readMinutes(dto.body ?? ''),
      status: 'draft',
    });
  }

  override update(id: string, dto: UpdatePostDto) {
    return super.update(
      id,
      dto.body === undefined ? dto : { ...dto, readMinutes: readMinutes(dto.body) },
    );
  }

  async listPublic(q: PublicPostsQueryDto): Promise<Paginated<PostCard>> {
    const filter = { ...PUBLISHED, ...(q.tag && { tags: q.tag }) };
    const page = await this.repo.findPaginated(filter, { ...q, sort: undefined }, { body: 0 });
    return page.map((d) => this.toResponse(d) as PostCard);
  }

  async listAdmin(q: AdminPostsQueryDto) {
    const filter: Record<string, unknown> = {};
    if (q.status) filter.status = q.status;
    if (q.tag) filter.tags = q.tag;
    if (q.q) {
      const rx = { $regex: escapeRegex(q.q), $options: 'i' };
      filter.$or = [{ title: rx }, { dek: rx }, { slug: rx }];
    }
    const page = await this.repo.findPaginated(filter, q, { body: 0 });
    return page.map((d) => this.toResponse(d) as PostCard);
  }

  async detailBySlug(slug: string) {
    const doc = await this.repo.findOne({ ...PUBLISHED, slug: slug.toLowerCase() });
    if (!doc) throw AppException.notFound('Post not found');
    const related = doc.tags.length
      ? await this.repo.find(
          { ...PUBLISHED, _id: { $ne: doc._id }, tags: { $in: doc.tags } },
          { sort: SORT, limit: RELATED_LIMIT, projection: { body: 0 } },
        )
      : [];
    return { ...this.toResponse(doc), related: related.map((r) => this.toResponse(r) as PostCard) };
  }

  async publish(id: string, published: boolean) {
    const doc = await this.getDoc(id);
    return super.update(id, {
      status: published ? 'published' : 'draft',
      publishedAt: published ? (doc.publishedAt ?? new Date()) : null,
    });
  }
}
