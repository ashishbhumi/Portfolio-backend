import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';

import { Counter } from './counter.schema';

@Injectable()
export class CountersService {
  constructor(@InjectModel(Counter.name) private readonly counters: Model<Counter>) {}

  /**
   * Atomically increments and returns the next number of a sequence.
   * A single $inc with upsert means two parallel callers never get the same value.
   */
  async next(key: string): Promise<number> {
    const doc = await this.counters
      .findOneAndUpdate(
        { _id: key },
        { $inc: { seq: 1 } },
        { upsert: true, returnDocument: 'after' },
      )
      .lean<Counter>()
      .exec();
    return doc.seq;
  }
}
