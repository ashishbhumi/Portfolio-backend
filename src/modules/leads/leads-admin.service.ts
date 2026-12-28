import { Injectable } from '@nestjs/common';
import { Types } from 'mongoose';

import type { LeadStatus } from '@/common/constants/enums';
import { AppException } from '@/common/exceptions/app.exception';
import { ErrorCode } from '@/common/exceptions/error-codes';
import type { Paginated } from '@/common/interfaces/paginated.interface';
import type { AuthUser } from '@/common/interfaces/request.interface';

import type { QueryLeadsDto } from './dto/query-leads.dto';
import {
  toLeadDetailResponse,
  toLeadResponse,
  type LeadDetailResponse,
  type LeadResponse,
} from './dto/lead-response';
import { LeadsRepository, type LeadCounts } from './repositories/leads.repository';

/** Optional hook so the bookings module can attach calls to the lead detail (no import cycle). */
export abstract class LeadBookingsReader {
  abstract forLead(leadId: string): Promise<unknown[]>;
}

@Injectable()
export class LeadsAdminService {
  private bookings?: LeadBookingsReader;

  constructor(private readonly leads: LeadsRepository) {}

  registerBookingsReader(reader: LeadBookingsReader): void {
    this.bookings = reader;
  }

  async list(query: QueryLeadsDto): Promise<Paginated<LeadResponse>> {
    const page = await this.leads.findForAdmin(query);
    const counts = await this.leads.notesCounts(page.items.map((l) => l._id));
    return page.map((l) => toLeadResponse({ ...l, notesCount: counts.get(l._id.toString()) ?? 0 }));
  }

  counts(): Promise<LeadCounts> {
    return this.leads.counts();
  }

  async detail(id: string, { markRead = false } = {}): Promise<LeadDetailResponse> {
    if (markRead) await this.leads.markReadIfUnread(id);
    const lead = await this.leads.findById(id);
    if (!lead) throw AppException.notFound('Lead not found', ErrorCode.LEAD_NOT_FOUND);
    const bookings = (await this.bookings?.forLead(id)) ?? [];
    return toLeadDetailResponse(lead, bookings);
  }

  async changeStatus(
    id: string,
    status: LeadStatus,
    by: AuthUser | null,
  ): Promise<LeadDetailResponse> {
    await this.ensureExists(id);
    await this.leads.changeStatus(id, status, {
      status,
      at: new Date(),
      by: by ? { id: new Types.ObjectId(by.id), name: by.name } : null,
    });
    return this.detail(id);
  }

  async addNote(id: string, body: string, by: AuthUser): Promise<LeadDetailResponse> {
    const updated = await this.leads.addNote(id, {
      body,
      at: new Date(),
      by: { id: new Types.ObjectId(by.id), name: by.name },
    });
    if (!updated) throw AppException.notFound('Lead not found', ErrorCode.LEAD_NOT_FOUND);
    return this.detail(id);
  }

  async markRead(id: string, read: boolean): Promise<LeadDetailResponse> {
    const updated = await this.leads.updateById(id, { $set: { readAt: read ? new Date() : null } });
    if (!updated) throw AppException.notFound('Lead not found', ErrorCode.LEAD_NOT_FOUND);
    return this.detail(id);
  }

  async remove(id: string): Promise<void> {
    if (!(await this.leads.deleteById(id)))
      throw AppException.notFound('Lead not found', ErrorCode.LEAD_NOT_FOUND);
  }

  private async ensureExists(id: string): Promise<void> {
    if (!(await this.leads.count({ _id: id }))) {
      throw AppException.notFound('Lead not found', ErrorCode.LEAD_NOT_FOUND);
    }
  }
}
