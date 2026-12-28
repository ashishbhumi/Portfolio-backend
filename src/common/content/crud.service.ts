import type { QueryFilter, SortOrder } from 'mongoose';

import { AppException } from '@/common/exceptions/app.exception';
import type { Lean } from '@/common/repositories/base.repository';
import { toDottedSet, withId } from '@/common/utils/with-id';

import type { ModelRepository } from './model.repository';

export type WithId<T> = Omit<Lean<T>, '_id'> & { id: string };

/**
 * Create / read / update / delete for a content collection.
 * Duplicate keys (e.g. slug) become 409 through the global exception filter.
 */
export class CrudService<T> {
  constructor(
    protected readonly repo: ModelRepository<T>,
    protected readonly label: string, // "Testimonial", used in 404 messages
  ) {}

  protected toResponse(doc: Lean<T>): WithId<T> {
    return withId(doc);
  }

  async list(
    filter: QueryFilter<T> = {},
    sort?: Record<string, SortOrder>,
    limit?: number,
  ): Promise<WithId<T>[]> {
    const docs = await this.repo.find(filter, { sort, limit });
    return docs.map((d) => this.toResponse(d));
  }

  async get(id: string): Promise<WithId<T>> {
    return this.toResponse(await this.getDoc(id));
  }

  /** `data` is a validated DTO; Mongoose casts ids and applies defaults. */
  async create(data: object): Promise<WithId<T>> {
    return this.toResponse(await this.repo.create(data));
  }

  /** Partial update: nested objects (seo, sections…) merge field by field. */
  async update(id: string, data: object): Promise<WithId<T>> {
    const $set = toDottedSet({ ...data });
    const doc = Object.keys($set).length
      ? await this.repo.updateById(id, { $set })
      : await this.repo.findById(id);
    if (!doc) throw AppException.notFound(`${this.label} not found`);
    return this.toResponse(doc);
  }

  async remove(id: string): Promise<null> {
    if (!(await this.repo.deleteById(id))) throw AppException.notFound(`${this.label} not found`);
    return null;
  }

  protected async getDoc(id: string): Promise<Lean<T>> {
    const doc = await this.repo.findById(id);
    if (!doc) throw AppException.notFound(`${this.label} not found`);
    return doc;
  }
}
