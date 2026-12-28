import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';

import { BaseRepository, type Lean } from '@/common/repositories/base.repository';

import { Admin, MAX_SESSIONS, type RefreshSession } from './schemas/admin.schema';

@Injectable()
export class AdminsRepository extends BaseRepository<Admin> {
  protected readonly sortable = ['createdAt', 'name'] as const;

  constructor(@InjectModel(Admin.name) model: Model<Admin>) {
    super(model);
  }

  findByEmailWithSecrets(email: string): Promise<Lean<Admin> | null> {
    return this.model
      .findOne({ email: email.toLowerCase().trim() })
      .select('+passwordHash +twoFactorSecret')
      .lean<Lean<Admin>>()
      .exec();
  }

  findByIdWithSecrets(id: string, fields = '+twoFactorSecret +twoFactorPendingSecret +sessions') {
    return this.model.findById(id).select(fields).lean<Lean<Admin>>().exec();
  }

  /** Adds a session and keeps only the newest MAX_SESSIONS, dropping expired ones. */
  async addSession(id: string, session: RefreshSession): Promise<void> {
    await this.model
      .updateOne({ _id: id }, { $pull: { sessions: { expiresAt: { $lte: new Date() } } } })
      .exec();
    await this.model
      .updateOne(
        { _id: id },
        {
          $push: { sessions: { $each: [session], $slice: -MAX_SESSIONS } },
          $set: { lastLoginAt: new Date() },
        },
      )
      .exec();
  }

  /**
   * Atomically removes the session with this hash.
   * Returns false when it wasn't there (already used → possible token theft).
   */
  async consumeSession(id: string, hash: string): Promise<boolean> {
    const res = await this.model
      .updateOne({ _id: id, 'sessions.hash': hash }, { $pull: { sessions: { hash } } })
      .exec();
    return res.modifiedCount === 1;
  }

  async revokeAllSessions(id: string): Promise<void> {
    await this.model.updateOne({ _id: id }, { $set: { sessions: [] } }).exec();
  }
}
