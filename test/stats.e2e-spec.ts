import { getModelToken } from '@nestjs/mongoose';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { Model } from 'mongoose';
import request from 'supertest';

import { Booking } from '@/modules/bookings/schemas/booking.schema';
import { Lead } from '@/modules/leads/schemas/lead.schema';
import { istDateKey, istWeekStart } from '@/modules/stats/ist-weeks.util';

import { seedAdmins } from './utils/auth';
import { API, createTestApp } from './utils/create-test-app';
import { pluck } from './utils/pluck';

const DAY = 86_400_000;
const ago = (d: number) => new Date(Date.now() - d * DAY);

let seq = 0;
function lead(
  days: number,
  score: string,
  tier: string,
  currency: string,
  status: string,
  source: object = {},
) {
  seq += 1;
  const createdAt = ago(days);
  return {
    reference: `BRF-2026-${String(seq).padStart(4, '0')}`,
    brief: { projectTypes: ['saas'], budget: { tier, currency } },
    contact: { name: `Lead ${seq}`, email: `l${seq}@x.in` },
    source,
    score,
    status,
    statusHistory: [],
    notes: [],
    meta: {},
    consentAt: createdAt,
    deleteAfter: new Date(createdAt.getTime() + 700 * DAY),
    readAt: null,
    createdAt,
    updatedAt: createdAt,
  };
}

const LEADS = [
  lead(1, 'hot', 'm', 'INR', 'new', { utmSource: 'linkedin' }),
  lead(2, 'warm', 's', 'USD', 'contacted', { referrer: 'https://www.google.com/search?q=dev' }),
  lead(3, 'cold', 'xs', 'INR', 'won'),
  lead(9, 'hot', 'l', 'INR', 'proposal_sent', { utmSource: 'LinkedIn ' }),
  lead(10, 'hot', 'm', 'USD', 'lost'),
  lead(40, 'cold', 'unsure', 'INR', 'won', { utmSource: 'twitter' }),
  lead(100, 'hot', 'm', 'INR', 'new', { utmSource: 'old' }),
];

describe('GET /admin/stats/overview (e2e)', () => {
  let app: NestExpressApplication;
  let owner: string;

  beforeAll(async () => {
    app = await createTestApp();
    ({ owner } = await seedAdmins(app));
    // Native insert so createdAt is exactly what we say (Mongoose timestamps would overwrite it).
    await app.get<Model<Lead>>(getModelToken(Lead.name)).collection.insertMany(LEADS);
    const b = (uid: string, days: number, status: 'scheduled' | 'cancelled' | 'rescheduled') => ({
      calBookingId: uid,
      title: 'Discovery call',
      attendeeName: 'X',
      attendeeEmail: 'x@x.in',
      startTime: ago(-days),
      endTime: ago(-days),
      status,
      leadId: null,
    });
    await app
      .get<Model<Booking>>(getModelToken(Booking.name))
      .create([
        b('future', 2, 'scheduled'),
        b('recent', -10, 'scheduled'),
        b('old', -40, 'scheduled'),
        b('cancelled', 3, 'cancelled'),
        b('moved', 4, 'rescheduled'),
      ]);
  });
  afterAll(() => app.close());

  it('requires login', async () => {
    await request(app.getHttpServer()).get(`${API}/admin/stats/overview`).expect(401);
  });

  it('matches a manual count', async () => {
    const res = await request(app.getHttpServer())
      .get(`${API}/admin/stats/overview`)
      .set('Authorization', `Bearer ${owner}`)
      .expect(200);
    const d = res.body.data;

    expect(d.kpis).toEqual({
      newThisWeek: 3,
      newLastWeek: 2,
      hot: 3, // open hot: #1, #4, #7 (#5 is lost)
      callsBooked: 2, // future + 10 days ago, scheduled only
      conversionRate: 0.3333, // won 2 of 6 in the last 90 days
      // open: m INR 3.5L + s USD $10k×85 + l INR 7.5L + m INR 3.5L (paise)
      pipelineInr: 35_000_000 + 85_000_000 + 75_000_000 + 35_000_000,
    });

    expect(d.sources).toEqual([
      { source: 'direct', count: 2 },
      { source: 'linkedin', count: 2 },
      { source: 'google.com', count: 1 },
      { source: 'twitter', count: 1 },
    ]);

    expect(d.byStatus).toEqual({
      new: 2,
      contacted: 1,
      call_booked: 0,
      proposal_sent: 1,
      won: 2,
      lost: 1,
    });

    // 8 Monday-IST weeks, oldest first; each lead lands in its own week.
    expect(d.leadsPerWeek).toHaveLength(8);
    const expected = new Map<string, { hot: number; other: number }>();
    for (const l of LEADS) {
      const key = istDateKey(istWeekStart(l.createdAt));
      const w = expected.get(key) ?? { hot: 0, other: 0 };
      if (l.score === 'hot') w.hot += 1;
      else w.other += 1;
      expected.set(key, w);
    }
    for (const w of d.leadsPerWeek as { weekStart: string; hot: number; other: number }[]) {
      expect({ hot: w.hot, other: w.other }).toEqual(
        expected.get(w.weekStart) ?? { hot: 0, other: 0 },
      );
    }
    const total = (d.leadsPerWeek as { hot: number; other: number }[]).reduce(
      (s, w) => s + w.hot + w.other,
      0,
    );
    expect(total).toBe(6); // the 100-day-old lead is outside the window

    expect(d.recentLeads).toHaveLength(5);
    expect(d.recentLeads[0].reference).toBe(LEADS[0].reference);
    expect(pluck(d.upcomingCalls, 'calBookingId')).toEqual(['future']);
  });
});
