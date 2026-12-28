import type { QueryFilter, Model, ProjectionType, SortOrder, UpdateQuery } from 'mongoose';

import type { PaginationQueryDto } from '@/common/dto/pagination-query.dto';
import { Paginated } from '@/common/interfaces/paginated.interface';

export type Lean<T> = T & {
  _id: import('mongoose').Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
};

/** "-createdAt,title" → { createdAt: -1, title: 1 }, restricted to allowed fields. */
export function parseSort(
  sort: string | undefined,
  allowed: readonly string[],
  fallback: Record<string, SortOrder>,
): Record<string, SortOrder> {
  if (!sort) return fallback;
  const out: Record<string, SortOrder> = {};
  for (const part of sort.split(',')) {
    const desc = part.startsWith('-');
    const field = desc ? part.slice(1) : part;
    if (allowed.includes(field)) out[field] = desc ? -1 : 1;
  }
  return Object.keys(out).length ? out : fallback;
}

/**
 * The only layer that talks to Mongoose. Feature repositories extend this.
 * Reads return plain objects (.lean()) so services never mutate documents by accident.
 */
export abstract class BaseRepository<T> {
  protected abstract readonly sortable: readonly string[];
  protected readonly defaultSort: Record<string, SortOrder> = { createdAt: -1 };

  protected constructor(protected readonly model: Model<T>) {}

  findById(id: string, projection?: ProjectionType<T>): Promise<Lean<T> | null> {
    return this.model.findById(id, projection).lean<Lean<T>>().exec();
  }

  findOne(filter: QueryFilter<T>, projection?: ProjectionType<T>): Promise<Lean<T> | null> {
    return this.model.findOne(filter, projection).lean<Lean<T>>().exec();
  }

  find(
    filter: QueryFilter<T> = {},
    options: {
      sort?: Record<string, SortOrder>;
      limit?: number;
      projection?: ProjectionType<T>;
    } = {},
  ): Promise<Lean<T>[]> {
    const q = this.model.find(filter, options.projection).sort(options.sort ?? this.defaultSort);
    // Always bounded: a forgotten limit can't read a whole collection.
    q.limit(Math.min(options.limit ?? 500, 1000));
    return q.lean<Lean<T>[]>().exec();
  }

  async findPaginated(
    filter: QueryFilter<T>,
    query: Pick<PaginationQueryDto, 'page' | 'limit' | 'sort'>,
    projection?: ProjectionType<T>,
  ): Promise<Paginated<Lean<T>>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const sort = parseSort(query.sort, this.sortable, this.defaultSort);
    const [items, total] = await Promise.all([
      this.model
        .find(filter, projection)
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(limit)
        .lean<Lean<T>[]>()
        .exec(),
      this.model.countDocuments(filter).exec(),
    ]);
    return new Paginated(items, total, page, limit);
  }

  count(filter: QueryFilter<T> = {}): Promise<number> {
    return this.model.countDocuments(filter).exec();
  }

  async create(data: Partial<T>): Promise<Lean<T>> {
    const doc = await this.model.create(data);
    return doc.toObject() as Lean<T>;
  }

  updateById(id: string, update: UpdateQuery<T>): Promise<Lean<T> | null> {
    return this.model
      .findByIdAndUpdate(id, update, { returnDocument: 'after', runValidators: true })
      .lean<Lean<T>>()
      .exec();
  }

  async deleteById(id: string): Promise<boolean> {
    const res = await this.model.deleteOne({ _id: id } as QueryFilter<T>).exec();
    return res.deletedCount === 1;
  }
}
