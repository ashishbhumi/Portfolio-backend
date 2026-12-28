import type { PageMeta } from './api-response.interface';

/**
 * Returned by list endpoints. The transform interceptor recognises it
 * (instanceof) and moves `items` → `data` and the rest → `meta`.
 */
export class Paginated<T> {
  constructor(
    public readonly items: T[],
    public readonly total: number,
    public readonly page: number,
    public readonly limit: number,
  ) {}

  get meta(): PageMeta {
    return {
      page: this.page,
      limit: this.limit,
      total: this.total,
      totalPages: this.limit > 0 ? Math.ceil(this.total / this.limit) : 0,
    };
  }

  map<U>(fn: (item: T) => U): Paginated<U> {
    return new Paginated(this.items.map(fn), this.total, this.page, this.limit);
  }
}
