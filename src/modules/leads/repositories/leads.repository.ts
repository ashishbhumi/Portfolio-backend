import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Types, type Model, type PipelineStage, type QueryFilter } from 'mongoose';

import {
  LEAD_SCORES,
  LEAD_STATUSES,
  type LeadScore,
  type LeadStatus,
} from '@/common/constants/enums';
import type { Paginated } from '@/common/interfaces/paginated.interface';
import { BaseRepository, type Lean } from '@/common/repositories/base.repository';
import { escapeRegex } from '@/common/utils/regex';

import type { QueryLeadsDto } from '../dto/query-leads.dto';
import { Lead, type Note, type StatusEntry } from '../schemas/lead.schema';

/** Notes kept per lead (newest first); older ones are trimmed so the array stays bounded. */
export const MAX_NOTES = 500;

export interface LeadCounts {
  byStatus: Record<LeadStatus, number>;
  byScore: Record<LeadScore, number>;
  unread: number;
  total: number;
}

@Injectable()
export class LeadsRepository extends BaseRepository<Lead> {
  protected readonly sortable = ['createdAt', 'score', 'status', 'contact.name'] as const;

  constructor(@InjectModel(Lead.name) model: Model<Lead>) {
    super(model);
  }

  /** The raw model, for aggregations that belong to this collection (stats). */
  get collection(): Model<Lead> {
    return this.model;
  }

  buildAdminFilter(q: QueryLeadsDto): QueryFilter<Lead> {
    const filter: Record<string, unknown> = {};
    if (q.status) filter.status = q.status;
    if (q.score) filter.score = q.score;
    if (q.tier) filter['brief.budget.tier'] = q.tier;
    if (q.currency) filter['brief.budget.currency'] = q.currency;
    if (q.type) filter['brief.projectTypes'] = q.type;
    if (q.unread === true) filter.readAt = null;
    if (q.unread === false) filter.readAt = { $ne: null };
    const term = q.q?.trim();
    if (term) {
      const rx = { $regex: escapeRegex(term), $options: 'i' };
      filter.$or = [
        { 'contact.name': rx },
        { 'contact.email': rx },
        { 'contact.company': rx },
        { 'brief.message': rx },
        { reference: rx },
      ];
    }
    return filter;
  }

  /** List view: notes are replaced by a count (smaller payloads). */
  findForAdmin(q: QueryLeadsDto): Promise<Paginated<Lean<Lead>>> {
    return this.findPaginated(this.buildAdminFilter(q), q, { notes: 0, statusHistory: 0, meta: 0 });
  }

  async notesCounts(ids: Types.ObjectId[]): Promise<Map<string, number>> {
    const rows = await this.model
      .aggregate<{ _id: Types.ObjectId; n: number }>([
        { $match: { _id: { $in: ids } } },
        { $project: { n: { $size: '$notes' } } },
      ])
      .exec();
    return new Map(rows.map((r) => [r._id.toString(), r.n]));
  }

  async counts(): Promise<LeadCounts> {
    const pipeline: PipelineStage[] = [
      {
        $facet: {
          byStatus: [{ $group: { _id: '$status', n: { $sum: 1 } } }],
          byScore: [{ $group: { _id: '$score', n: { $sum: 1 } } }],
          unread: [{ $match: { readAt: null } }, { $count: 'n' }],
          total: [{ $count: 'n' }],
        },
      },
    ];
    const [row] = await this.model
      .aggregate<{
        byStatus: { _id: LeadStatus; n: number }[];
        byScore: { _id: LeadScore; n: number }[];
        unread: { n: number }[];
        total: { n: number }[];
      }>(pipeline)
      .exec();
    const zero = <K extends string>(keys: readonly K[]) =>
      Object.fromEntries(keys.map((k) => [k, 0])) as Record<K, number>;
    const byStatus = zero(LEAD_STATUSES);
    const byScore = zero(LEAD_SCORES);
    row?.byStatus.forEach((s) => (byStatus[s._id] = s.n));
    row?.byScore.forEach((s) => (byScore[s._id] = s.n));
    return { byStatus, byScore, unread: row?.unread[0]?.n ?? 0, total: row?.total[0]?.n ?? 0 };
  }

  /** Sets readAt only the first time (idempotent). */
  async markReadIfUnread(id: string): Promise<void> {
    await this.model.updateOne({ _id: id, readAt: null }, { $set: { readAt: new Date() } }).exec();
  }

  /** Changes status + appends history in one atomic write. No-op when unchanged. */
  async changeStatus(
    id: string,
    status: LeadStatus,
    entry: StatusEntry,
  ): Promise<Lean<Lead> | null> {
    return this.model
      .findOneAndUpdate(
        { _id: id, status: { $ne: status } },
        { $set: { status }, $push: { statusHistory: entry } },
        { returnDocument: 'after' },
      )
      .lean<Lean<Lead>>()
      .exec();
  }

  /** Moves a lead forward only from the given statuses (e.g. a booked call), recording a system entry. */
  async advanceStatus(id: string, from: readonly LeadStatus[], to: LeadStatus): Promise<boolean> {
    const res = await this.model
      .updateOne(
        { _id: id, status: { $in: from } },
        {
          $set: { status: to },
          $push: { statusHistory: { status: to, at: new Date(), by: null } },
        },
      )
      .exec();
    return res.modifiedCount === 1;
  }

  async addNote(id: string, note: Omit<Note, '_id'>): Promise<Lean<Lead> | null> {
    return this.model
      .findByIdAndUpdate(
        id,
        {
          $push: {
            notes: {
              $each: [{ ...note, _id: new Types.ObjectId() }],
              $position: 0,
              $slice: MAX_NOTES,
            },
          },
        },
        { returnDocument: 'after' },
      )
      .lean<Lean<Lead>>()
      .exec();
  }

  newestByEmail(email: string): Promise<Lean<Lead> | null> {
    return this.model
      .findOne({ 'contact.email': email.toLowerCase() } as QueryFilter<Lead>)
      .sort({ createdAt: -1 })
      .lean<Lean<Lead>>()
      .exec();
  }
}
