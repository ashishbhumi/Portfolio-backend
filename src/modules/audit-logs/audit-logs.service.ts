import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Types, type Model } from 'mongoose';

import { ModelRepository } from '@/common/content/model.repository';
import type { Lean } from '@/common/repositories/base.repository';

import type { QueryAuditLogsDto } from './dto/query-audit-logs.dto';
import { AuditLog, type AuditAction } from './schemas/audit-log.schema';

export interface AuditEntry {
  admin: { id: string; name: string } | null;
  action: AuditAction;
  method: string;
  path: string;
  entity: string;
  entityId: string | null;
  requestId: string;
}

@Injectable()
export class AuditLogsService {
  private readonly logger = new Logger(AuditLogsService.name);
  private readonly repo: ModelRepository<AuditLog>;

  constructor(@InjectModel(AuditLog.name) model: Model<AuditLog>) {
    this.repo = new ModelRepository(model, ['at'], { at: -1 });
  }

  /** Fire and forget: an audit failure is logged, never shown to the user. */
  record(entry: AuditEntry): void {
    this.repo
      .create({
        ...entry,
        admin: entry.admin
          ? { id: new Types.ObjectId(entry.admin.id), name: entry.admin.name }
          : null,
        at: new Date(),
      })
      .catch((err: unknown) => this.logger.error({ err }, 'Could not write audit log'));
  }

  async list(q: QueryAuditLogsDto) {
    const page = await this.repo.findPaginated(q.entity ? { entity: q.entity } : {}, {
      ...q,
      sort: undefined,
    });
    return page.map((d: Lean<AuditLog>) => ({
      id: d._id.toString(),
      admin: d.admin ? { id: d.admin.id.toString(), name: d.admin.name } : null,
      action: d.action,
      method: d.method,
      path: d.path,
      entity: d.entity,
      entityId: d.entityId ?? null,
      requestId: d.requestId,
      at: d.at,
    }));
  }
}
