import { getModelToken } from '@nestjs/mongoose';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { Model } from 'mongoose';
import request from 'supertest';

import { CountersService } from '@/core/database/counters/counters.service';
import { MAIL_PROVIDER } from '@/core/mail/mail.types';
import { Lead } from '@/modules/leads/schemas/lead.schema';

import { leadBody } from './factories/lead.factory';
import { API, clearDatabase, createTestApp } from './utils/create-test-app';
import { FakeMailProvider } from './utils/fake-mail';

describe('POST /leads (e2e)', () => {
  let app: NestExpressApplication;
  let mail: FakeMailProvider;
  let leads: Model<Lead>;

  // A fresh app per test: the 5/hour rate limit is per app instance.
  beforeEach(async () => {
    mail = new FakeMailProvider();
    app = await createTestApp({
      override: (b) => b.overrideProvider(MAIL_PROVIDER).useValue(mail),
    });
    leads = app.get(getModelToken(Lead.name));
    await clearDatabase(app);
  });
  afterEach(() => app.close());

  const post = (body: unknown) =>
    request(app.getHttpServer())
      .post(`${API}/leads`)
      .send(body as object);

  it('creates a lead, scores it, and returns a reference', async () => {
    const res = await post(leadBody()).expect(201);
    expect(res.body).toMatchObject({ success: true, message: 'Lead created' });
    expect(res.body.data.reference).toMatch(/^BRF-\d{4}-0001$/);

    const saved = await leads.findOne({ reference: res.body.data.reference }).lean();
    expect(saved).toMatchObject({
      score: 'hot',
      status: 'new',
      contact: { email: 'riya@acme.in', phone: '+919876543210', name: 'Riya Sharma' },
      source: { utmSource: 'linkedin', landingPage: '/services', referrer: null },
      brief: { stage: null, timeline: null },
    });
    expect(saved?.statusHistory).toHaveLength(1);
    expect(saved?.meta.ipHash).toMatch(/^[a-f0-9]{64}$/);
    expect(saved?.deleteAfter.getTime()).toBeGreaterThan(Date.now() + 700 * 24 * 3600 * 1000);
  });

  it('sends the owner alert and the client confirmation', async () => {
    await post(leadBody()).expect(201);
    await mail.waitFor(2);
    const to = mail.sent.map((m) => m.to).sort();
    expect(to).toEqual(['owner@test.dev', 'riya@acme.in']);
    const alert = mail.sent.find((m) => m.to === 'owner@test.dev');
    expect(alert?.subject).toContain('Hot');
    expect(alert?.html).toContain('wa.me/919876543210');
  });

  it('escapes HTML from the visitor in emails', async () => {
    await post(leadBody({ contact: { name: '<script>x</script>', email: 'x@y.dev' } })).expect(201);
    await mail.waitFor(2);
    expect(mail.sent.every((m) => !m.html.includes('<script>'))).toBe(true);
  });

  it.each([
    ['xs', undefined, 'cold'],
    ['s', undefined, 'warm'],
    ['unsure', 'Not sure, want to talk', 'warm'],
    ['l', undefined, 'hot'],
  ])('scores tier %s → %s', async (tier, message, score) => {
    const res = await post(
      leadBody({
        brief: { projectTypes: ['website'], budget: { tier, currency: 'USD' }, message },
      }),
    ).expect(201);
    const saved = await leads.findOne({ reference: res.body.data.reference }).lean();
    expect(saved?.score).toBe(score);
  });

  it('returns field errors with dotted paths', async () => {
    const res = await post(
      leadBody({
        brief: { projectTypes: [], budget: { tier: 'huge', currency: 'EUR' } },
        contact: { name: 'R', email: 'nope', phone: '12' },
      }),
    ).expect(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(Object.keys(res.body.error.fields)).toEqual(
      expect.arrayContaining([
        'brief.projectTypes',
        'brief.budget.tier',
        'brief.budget.currency',
        'contact.name',
        'contact.email',
        'contact.phone',
      ]),
    );
    expect(await leads.countDocuments()).toBe(0);
  });

  it('honeypot: answers 201 but saves nothing and sends nothing', async () => {
    const res = await post(leadBody({ website_url: 'http://spam.example' })).expect(201);
    expect(res.body.data.reference).toMatch(/^BRF-\d{4}-\d{4}$/);
    expect(await leads.countDocuments()).toBe(0);
    await new Promise((r) => setTimeout(r, 50));
    expect(mail.sent).toHaveLength(0);
  });

  it('rate limits after 5 briefs per hour', async () => {
    for (let i = 0; i < 5; i++) await post(leadBody()).expect(201);
    const res = await post(leadBody()).expect(429);
    expect(res.body.error.code).toBe('RATE_LIMITED');
    expect(res.headers['retry-after']).toBeDefined();
  });

  it('generates unique references under concurrency', async () => {
    const counters = app.get(CountersService);
    const values = await Promise.all(Array.from({ length: 20 }, () => counters.next('race-test')));
    expect(new Set(values).size).toBe(20);
    expect(Math.max(...values)).toBe(20);
  });
});
