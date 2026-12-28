import type {
  BudgetTier,
  Currency,
  LeadScore,
  LeadStatus,
  ProjectType,
} from '@/common/constants/enums';
import type { Lean } from '@/common/repositories/base.repository';

import type { Lead } from '../schemas/lead.schema';

/**
 * Explicit mappers: only these fields leave the API.
 * Internal fields (meta.ipHash, userAgent, deleteAfter) never do.
 */
export interface LeadResponse {
  id: string;
  reference: string;
  brief: {
    projectTypes: ProjectType[];
    budget: { tier: BudgetTier; currency: Currency };
    message: string | null;
    stage: string | null;
    timeline: string | null;
  };
  contact: {
    name: string;
    email: string;
    phone: string | null;
    company: string | null;
    timezone: string | null;
  };
  source: {
    utmSource: string | null;
    utmMedium: string | null;
    utmCampaign: string | null;
    referrer: string | null;
    landingPage: string | null;
  };
  score: LeadScore;
  status: LeadStatus;
  readAt: Date | null;
  consentAt: Date;
  notesCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface ActorResponse {
  id: string;
  name: string;
}

export interface LeadDetailResponse extends LeadResponse {
  statusHistory: { status: LeadStatus; at: Date; by: ActorResponse | null }[];
  notes: { id: string; body: string; at: Date; by: ActorResponse }[];
  bookings: unknown[];
}

const actor = (
  a: { id: { toString(): string }; name: string } | null | undefined,
): ActorResponse | null => (a ? { id: a.id.toString(), name: a.name } : null);

export function toLeadResponse(lead: Lean<Lead> & { notesCount?: number }): LeadResponse {
  return {
    id: lead._id.toString(),
    reference: lead.reference,
    brief: {
      projectTypes: lead.brief.projectTypes,
      budget: { tier: lead.brief.budget.tier, currency: lead.brief.budget.currency },
      message: lead.brief.message ?? null,
      stage: lead.brief.stage ?? null,
      timeline: lead.brief.timeline ?? null,
    },
    contact: {
      name: lead.contact.name,
      email: lead.contact.email,
      phone: lead.contact.phone ?? null,
      company: lead.contact.company ?? null,
      timezone: lead.contact.timezone ?? null,
    },
    source: {
      utmSource: lead.source?.utmSource ?? null,
      utmMedium: lead.source?.utmMedium ?? null,
      utmCampaign: lead.source?.utmCampaign ?? null,
      referrer: lead.source?.referrer ?? null,
      landingPage: lead.source?.landingPage ?? null,
    },
    score: lead.score,
    status: lead.status,
    readAt: lead.readAt ?? null,
    consentAt: lead.consentAt,
    notesCount: lead.notesCount ?? lead.notes?.length ?? 0,
    createdAt: lead.createdAt,
    updatedAt: lead.updatedAt,
  };
}

export function toLeadDetailResponse(
  lead: Lean<Lead>,
  bookings: unknown[] = [],
): LeadDetailResponse {
  return {
    ...toLeadResponse(lead),
    statusHistory: (lead.statusHistory ?? []).map((h) => ({
      status: h.status,
      at: h.at,
      by: actor(h.by),
    })),
    notes: (lead.notes ?? []).map((n) => ({
      id: n._id.toString(),
      body: n.body,
      at: n.at,
      by: actor(n.by)!,
    })),
    bookings,
  };
}
