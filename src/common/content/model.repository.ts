import type { Model, SortOrder } from 'mongoose';

import { BaseRepository } from '@/common/repositories/base.repository';

/**
 * A ready-to-use repository for simple content collections:
 *   new ModelRepository(model, ['order', 'createdAt'], { order: 1 })
 * Feature modules with richer queries extend BaseRepository instead (see LeadsRepository).
 */
export class ModelRepository<T> extends BaseRepository<T> {
  protected override readonly defaultSort: Record<string, SortOrder>;

  constructor(
    model: Model<T>,
    protected readonly sortable: readonly string[],
    defaultSort: Record<string, SortOrder> = { createdAt: -1 },
  ) {
    super(model);
    this.defaultSort = defaultSort;
  }

  /** Sets `order` to each id's index in one round trip. */
  async reorder(ids: string[]): Promise<void> {
    if (!ids.length) return;
    await this.model.bulkWrite(
      ids.map((id, index) => ({
        updateOne: { filter: { _id: id }, update: { $set: { order: index } } },
      })) as Parameters<Model<T>['bulkWrite']>[0],
    );
  }

  get raw(): Model<T> {
    return this.model;
  }
}
