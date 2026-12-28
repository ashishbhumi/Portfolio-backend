import { createHmac } from 'node:crypto';

import { getModelToken } from '@nestjs/mongoose';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { Model } from 'mongoose';
import request from 'supertest';

import { Booking } from '@/modules/bookings/schemas/booking.schema';
import { Lead } from '@/modules/leads/schemas/lead.schema';

import { seedAdmins } from './utils/auth';
import { API, createTestApp } from './utils/create-test-app';

const SECRET = 'test-cal-secret'; // test-env.cjs
const sign = (raw: string) => createHmac('sha256', SECRET).update(raw).digest('hex');
const inDays = (d: number) => new Date(Date.now() + d * 86_400_000).toISOString();

function calEvent(triggerEvent: string, payload: Record<string, unknown>) {
  return JSON.stringify({
    triggerEvent,
    createdAt: new Date().toISOString(),
    payload: {
      title: 'Discovery call',
      startTime: inDays(2),
      endTime: inDays(2.02),
      attendees: [{ name: 'Riya Sharma', email: 'riya@acme.in', timeZone: 'Asia/Kolkata' }],
      videoCallData: { url: 'https://meet.google.com/abc-defg-hij' },
      ...payload,
    },
  });
}

describe('Cal.com bookings (e2e)', () => {
  let app: NestExpressApplication;
  let leads: Model<Lead>;
  let bookings: Model<Booking>;
  let owner: string;
  let leadA: string; // matched by email
  let leadB: string; // matched by reference

  beforeAll(async () => {
    app = await createTestApp();
    leads = app.get(getModelToken(Lead.name));
    bookings = app.get(getModelToken(Booking.name));
    ({ owner } = await seedAdmins(app));
    const base = {
      brief: { projectTypes: ['saas'], budget: { tier: 'm', currency: 'INR' } },
      score: 'hot',
      consentAt: new Date(),
      deleteAfter: new Date(Date.now() + 86_400_000 * 700),
      statusHistory: [{ status: 'new', at: new Date(), by: null }],
    };
    const [a, b] = await leads.insertMany([
      {
        ...base,
        reference: 'BRF-2026-0101',
        status: 'new',
        contact: { name: 'Riya', email: 'riya@acme.in' },
      },
      {
        ...base,
        reference: 'BRF-2026-0102',
        status: 'proposal_sent',
        contact: { name: 'Kabir', email: 'kabir@x.in' },
      },
    ]);
    leadA = a._id.toString();
    leadB = b._id.toString();
  });
  afterAll(() => app.close());

  const hook = (raw: string, signature = sign(raw)) =>
    request(app.getHttpServer())
      .post(`${API}/webhooks/cal`)
      .set('Content-Type', 'application/json')
      .set('x-cal-signature-256', signature)
      .send(raw);

  it('rejects a missing or wrong signature with 401', async () => {
    const raw = calEvent('BOOKING_CREATED', { uid: 'uid-x' });
    const res = await hook(raw, 'deadbeef').expect(401);
    expect(res.body.error.code).toBe('INVALID_SIGNATURE');
    await request(app.getHttpServer()).post(`${API}/webhooks/cal`).send({}).expect(401);
    // a re-serialised body has a different signature
    await hook(JSON.stringify(JSON.parse(raw), null, 2), sign(raw)).expect(401);
  });

  it('creates once even when the same event arrives twice, and books the lead', async () => {
    const raw = calEvent('BOOKING_CREATED', { uid: 'uid-1' });
    const first = await hook(raw).expect(200);
    expect(first.body).toEqual({ ok: true, bookingId: expect.any(String) });
    const second = await hook(raw).expect(200);
    expect(second.body.bookingId).toBe(first.body.bookingId);
    expect(await bookings.countDocuments({ calBookingId: 'uid-1' })).toBe(1);

    const lead = await leads.findById(leadA).lean();
    expect(lead?.status).toBe('call_booked');
    expect(lead?.statusHistory.filter((h) => h.status === 'call_booked')).toHaveLength(1);
  });

  it('matches by BRF reference first and does not move later-stage leads', async () => {
    const raw = calEvent('BOOKING_CREATED', {
      uid: 'uid-2',
      attendees: [{ name: 'Someone', email: 'riya@acme.in' }],
      responses: { notes: { value: 'Re: my brief BRF-2026-0102' } },
    });
    const id = (await hook(raw).expect(200)).body.bookingId as string;
    const b = await bookings.findById(id).lean();
    expect(b?.leadId?.toString()).toBe(leadB);
    expect(b?.leadReference).toBe('BRF-2026-0102');
    expect((await leads.findById(leadB).lean())?.status).toBe('proposal_sent');
  });

  it('handles reschedule and cancel', async () => {
    await hook(
      calEvent('BOOKING_RESCHEDULED', {
        uid: 'uid-1b',
        rescheduleUid: 'uid-1',
        startTime: inDays(3),
        endTime: inDays(3.02),
      }),
    ).expect(200);
    expect((await bookings.findOne({ calBookingId: 'uid-1' }).lean())?.status).toBe('rescheduled');
    expect((await bookings.findOne({ calBookingId: 'uid-1b' }).lean())?.status).toBe('scheduled');

    await hook(calEvent('BOOKING_CANCELLED', { uid: 'uid-2' })).expect(200);
    expect((await bookings.findOne({ calBookingId: 'uid-2' }).lean())?.status).toBe('cancelled');

    const ignored = await hook(calEvent('MEETING_ENDED', { uid: 'uid-1b' })).expect(200);
    expect(ignored.body).toEqual({ ok: true, bookingId: null });
  });

  it('lists upcoming bookings for admin and shows them in lead detail', async () => {
    await hook(
      calEvent('BOOKING_CREATED', {
        uid: 'uid-past',
        startTime: inDays(-5),
        endTime: inDays(-4.98),
      }),
    ).expect(200);
    const auth = { Authorization: `Bearer ${owner}` };
    const upcoming = await request(app.getHttpServer())
      .get(`${API}/admin/bookings?upcoming=true`)
      .set(auth)
      .expect(200);
    const ids = (upcoming.body.data as { calBookingId: string }[]).map((b) => b.calBookingId);
    expect(ids).toEqual(['uid-1b']); // uid-1 was replaced by uid-1b, uid-2 cancelled, uid-past is past
    const all = await request(app.getHttpServer())
      .get(`${API}/admin/bookings?leadId=${leadA}`)
      .set(auth)
      .expect(200);
    expect(all.body.meta.total).toBe(3);

    const detail = await request(app.getHttpServer())
      .get(`${API}/admin/leads/${leadA}`)
      .set(auth)
      .expect(200);
    const statuses = (detail.body.data.bookings as { status: string }[]).map((b) => b.status);
    expect(statuses.sort()).toEqual(['rescheduled', 'scheduled', 'scheduled']);
    expect(detail.body.data.bookings[0]).toMatchObject({
      meetingUrl: 'https://meet.google.com/abc-defg-hij',
      leadReference: 'BRF-2026-0101',
    });
  });
});
