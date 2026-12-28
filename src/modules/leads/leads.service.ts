import { Inject, Injectable } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { EventEmitter2 } from '@nestjs/event-emitter';

import { sha256 } from '@/common/utils/hash';
import { formatReference, istYear } from '@/common/utils/reference-id';
import { appConfig } from '@/core/config';
import { CountersService } from '@/core/database/counters/counters.service';

import type { CreateLeadDto } from './dto/create-lead.dto';
import { LEAD_CREATED, LeadCreatedEvent } from './events/lead-created.event';
import { scoreLead } from './lead-score.util';
import { LeadsRepository } from './repositories/leads.repository';
import { LEAD_RETENTION_MONTHS } from './schemas/lead.schema';

export interface RequestMeta {
  ip?: string | null;
  userAgent?: string | null;
}

@Injectable()
export class LeadsService {
  constructor(
    private readonly leads: LeadsRepository,
    private readonly counters: CountersService,
    private readonly events: EventEmitter2,
    @Inject(appConfig.KEY) private readonly app: ConfigType<typeof appConfig>,
  ) {}

  async create(dto: CreateLeadDto, meta: RequestMeta = {}): Promise<{ reference: string }> {
    const now = new Date();
    const year = istYear(now);
    const reference = formatReference(year, await this.counters.next(`lead-${year}`));

    const deleteAfter = new Date(now);
    deleteAfter.setMonth(deleteAfter.getMonth() + LEAD_RETENTION_MONTHS);

    const lead = await this.leads.create({
      reference,
      brief: {
        projectTypes: dto.brief.projectTypes,
        budget: dto.brief.budget,
        message: dto.brief.message ?? null,
        stage: dto.brief.stage ?? null,
        timeline: dto.brief.timeline ?? null,
      },
      contact: {
        name: dto.contact.name,
        email: dto.contact.email.toLowerCase(),
        phone: dto.contact.phone ?? null,
        company: dto.contact.company ?? null,
        timezone: dto.contact.timezone ?? null,
      },
      source: {
        utmSource: dto.source?.utmSource ?? null,
        utmMedium: dto.source?.utmMedium ?? null,
        utmCampaign: dto.source?.utmCampaign ?? null,
        referrer: dto.source?.referrer ?? null,
        landingPage: dto.source?.landingPage ?? null,
      },
      score: scoreLead(dto.brief.budget.tier, dto.brief.message),
      status: 'new',
      statusHistory: [{ status: 'new', at: now, by: null }],
      meta: {
        ipHash: meta.ip ? sha256(`${this.app.ipHashSalt}:${meta.ip}`) : null,
        userAgent: meta.userAgent?.slice(0, 300) ?? null,
      },
      consentAt: now,
      deleteAfter,
    });

    // Fire-and-forget: listeners (emails) must never slow down or fail the request.
    this.events.emit(LEAD_CREATED, new LeadCreatedEvent(lead));
    return { reference };
  }
}
