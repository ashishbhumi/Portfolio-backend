import type { INestApplicationContext } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Types, type Model } from 'mongoose';

import type { LeadStatus } from '@/common/constants/enums';
import { formatReference, istYear } from '@/common/utils/reference-id';
import { CountersService } from '@/core/database/counters/counters.service';
import { Booking } from '@/modules/bookings/schemas/booking.schema';
import { scoreLead } from '@/modules/leads/lead-score.util';
import { LEAD_RETENTION_MONTHS, Lead } from '@/modules/leads/schemas/lead.schema';

import { DEMO_LEADS } from './data/demo-leads';

/** Marks seeded rows, so a re-run can skip them or `--reset` can remove them. */
export const DEMO_MARKER = 'seed:demo-leads';

const DAY = 86_400_000;
const HOUR = 3_600_000;
/** Order a lead walks through; the history is rebuilt up to its current status. */
const PATH: LeadStatus[] = ['new', 'contacted', 'call_booked', 'proposal_sent'];

function historyFor(status: LeadStatus, createdAt: Date) {
  const steps =
    status === 'won' || status === 'lost'
      ? [...PATH.slice(0, 3), status]
      : PATH.slice(0, PATH.indexOf(status) + 1);
  return steps.map((s, i) => ({
    status: s,
    at: new Date(createdAt.getTime() + i * 6 * HOUR),
    by: i === 0 || s === 'call_booked' ? null : { id: new Types.ObjectId(), name: 'Owner' },
  }));
}

export async function seedDemoLeads(app: INestApplicationContext, reset = false): Promise<void> {
  const leads = app.get<Model<Lead>>(getModelToken(Lead.name));
  const bookings = app.get<Model<Booking>>(getModelToken(Booking.name));
  const counters = app.get(CountersService);

  const existing = await leads.countDocuments({ 'meta.userAgent': DEMO_MARKER });
  if (existing && !reset) {
    console.log(`Demo leads already present (${existing}). Use --reset to recreate them.`);
    return;
  }
  if (existing) {
    const ids = (await leads.find({ 'meta.userAgent': DEMO_MARKER }, { _id: 1 }).lean()).map(
      (l) => l._id,
    );
    await bookings.deleteMany({ leadId: { $in: ids } });
    await leads.deleteMany({ _id: { $in: ids } });
  }

  const now = Date.now();
  const year = istYear();
  // Oldest first, so references increase with time like real ones.
  const ordered = [...DEMO_LEADS].sort((a, b) => b.daysAgo - a.daysAgo);
  const docs = [];
  const calls: object[] = [];
  for (const [i, d] of ordered.entries()) {
    const createdAt = new Date(now - d.daysAgo * DAY - (i % 5) * 2 * HOUR - 20 * 60_000);
    const reference = formatReference(year, await counters.next(`lead-${year}`));
    const _id = new Types.ObjectId();
    const deleteAfter = new Date(createdAt);
    deleteAfter.setMonth(deleteAfter.getMonth() + LEAD_RETENTION_MONTHS);
    docs.push({
      _id,
      reference,
      brief: {
        projectTypes: d.types,
        budget: { tier: d.tier, currency: d.currency },
        message: d.message,
        stage: null,
        timeline: null,
      },
      contact: {
        name: d.name,
        email: d.email,
        phone: d.phone,
        company: d.company,
        timezone: d.timezone,
      },
      source: {
        utmSource: d.source.utmSource ?? null,
        utmMedium: d.source.utmMedium ?? null,
        utmCampaign: d.source.utmCampaign ?? null,
        referrer: d.source.referrer ?? null,
        landingPage: d.source.landingPage ?? '/start',
      },
      score: scoreLead(d.tier, d.message),
      status: d.status,
      statusHistory: historyFor(d.status, createdAt),
      notes: (d.notes ?? []).map((body, n) => ({
        _id: new Types.ObjectId(),
        body,
        at: new Date(createdAt.getTime() + (n + 1) * 8 * HOUR),
        by: { id: new Types.ObjectId(), name: 'Owner' },
      })),
      meta: { ipHash: null, userAgent: DEMO_MARKER },
      consentAt: createdAt,
      deleteAfter,
      readAt: d.read ? new Date(createdAt.getTime() + HOUR) : null,
      createdAt,
      updatedAt: createdAt,
    });
    if (d.callInDays !== undefined) {
      const start = new Date(now + d.callInDays * DAY);
      start.setUTCMinutes(0, 0, 0);
      calls.push({
        calBookingId: `demo-${reference}`,
        leadId: _id,
        leadReference: reference,
        title: `Discovery call with ${d.name}`,
        attendeeName: d.name,
        attendeeEmail: d.email,
        startTime: start,
        endTime: new Date(start.getTime() + 30 * 60_000),
        status: 'scheduled',
        meetingUrl: 'https://meet.google.com/demo-call-link',
        createdAt,
        updatedAt: createdAt,
      });
    }
  }

  // Native inserts keep our createdAt (Mongoose timestamps would replace it).
  await leads.collection.insertMany(docs);
  if (calls.length) await bookings.collection.insertMany(calls);
  console.log(`Demo data seeded: ${docs.length} leads, ${calls.length} bookings (last 8 weeks).`);
}
