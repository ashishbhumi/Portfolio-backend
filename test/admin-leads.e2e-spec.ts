import { getModelToken } from '@nestjs/mongoose';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { Model } from 'mongoose';
import request from 'supertest';

import { Lead } from '@/modules/leads/schemas/lead.schema';

import { seedAdmins } from './utils/auth';
import { API, createTestApp } from './utils/create-test-app';

function leadDoc(i: number, over: Record<string, unknown> = {}) {
  return {
    reference: `BRF-2026-${String(i).padStart(4, '0')}`,
    brief: {
      projectTypes: ['saas'],
      budget: { tier: 'm', currency: 'INR' },
      message: `Brief ${i}`,
    },
    contact: { name: `Person ${i}`, email: `p${i}@example.in` },
    score: 'hot',
    status: 'new',
    consentAt: new Date(),
    deleteAfter: new Date(Date.now() + 86_400_000 * 700),
    statusHistory: [{ status: 'new', at: new Date(), by: null }],
    meta: { ipHash: 'x', userAgent: 'jest' },
    ...over,
  };
}

describe('Admin lead inbox (e2e)', () => {
  let app: NestExpressApplication;
  let leads: Model<Lead>;
  let owner: string;
  let editor: string;
  let ids: string[];

  beforeAll(async () => {
    app = await createTestApp();
    leads = app.get(getModelToken(Lead.name));
    ({ owner, editor } = await seedAdmins(app));
    const docs = await leads.insertMany([
      leadDoc(1),
      leadDoc(2, {
        score: 'warm',
        brief: { projectTypes: ['website'], budget: { tier: 's', currency: 'USD' } },
      }),
      leadDoc(3, {
        score: 'cold',
        status: 'won',
        contact: { name: 'Zara Khan', email: 'zara@studio.co', company: 'Studio (Pvt)' },
      }),
    ]);
    ids = docs.map((d) => d._id.toString());
  });
  afterAll(() => app.close());

  const get = (url: string, token = owner) =>
    request(app.getHttpServer()).get(`${API}${url}`).set('Authorization', `Bearer ${token}`);

  it('requires auth', async () => {
    const res = await request(app.getHttpServer()).get(`${API}/admin/leads`).expect(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('lists leads paginated without internal fields', async () => {
    const res = await get('/admin/leads?limit=2').expect(200);
    expect(res.body.meta).toEqual({ page: 1, limit: 2, total: 3, totalPages: 2 });
    expect(res.body.data[0]).toMatchObject({ id: expect.any(String), notesCount: 0, readAt: null });
    expect(res.body.data[0].meta).toBeUndefined();
    expect(JSON.stringify(res.body)).not.toContain('ipHash');
  });

  it('filters by score, tier, currency, type and status', async () => {
    expect((await get('/admin/leads?score=warm').expect(200)).body.data).toHaveLength(1);
    expect(
      (await get('/admin/leads?tier=s&currency=USD&type=website').expect(200)).body.data,
    ).toHaveLength(1);
    expect((await get('/admin/leads?status=won').expect(200)).body.data[0].contact.name).toBe(
      'Zara Khan',
    );
  });

  it('searches with q, escaping regex characters', async () => {
    expect((await get('/admin/leads?q=zara').expect(200)).body.data).toHaveLength(1);
    expect((await get('/admin/leads?q=(Pvt)').expect(200)).body.data).toHaveLength(1);
    expect((await get('/admin/leads?q=.*').expect(200)).body.data).toHaveLength(0);
  });

  it('rejects unknown filter values', async () => {
    const res = await get('/admin/leads?status=bogus').expect(400);
    expect(res.body.error.fields.status).toBeDefined();
  });

  it('returns counts', async () => {
    const res = await get('/admin/leads/counts').expect(200);
    expect(res.body.data).toMatchObject({ total: 3, unread: 3 });
    expect(res.body.data.byScore).toMatchObject({ hot: 1, warm: 1, cold: 1 });
    expect(res.body.data.byStatus).toMatchObject({ new: 2, won: 1, lost: 0 });
  });

  it('detail marks the lead read; unread filter follows', async () => {
    const res = await get(`/admin/leads/${ids[0]}`).expect(200);
    expect(res.body.data.readAt).not.toBeNull();
    expect(res.body.data).toMatchObject({
      statusHistory: expect.any(Array),
      notes: [],
      bookings: [],
    });
    expect((await get('/admin/leads?unread=true').expect(200)).body.data).toHaveLength(2);
    // mark unread again
    await request(app.getHttpServer())
      .patch(`${API}/admin/leads/${ids[0]}/read`)
      .set('Authorization', `Bearer ${owner}`)
      .send({ read: false })
      .expect(200);
    expect((await get('/admin/leads?unread=true').expect(200)).body.data).toHaveLength(3);
  });

  it('changes status, records who, and is a no-op when unchanged', async () => {
    const patch = (status: string) =>
      request(app.getHttpServer())
        .patch(`${API}/admin/leads/${ids[1]}/status`)
        .set('Authorization', `Bearer ${editor}`)
        .send({ status });
    const res = await patch('contacted').expect(200);
    expect(res.body.data.status).toBe('contacted');
    const history = res.body.data.statusHistory as { status: string }[];
    expect(history[history.length - 1]).toMatchObject({
      status: 'contacted',
      by: { name: 'Ed Itor' },
    });
    const again = await patch('contacted').expect(200);
    expect(again.body.data.statusHistory).toHaveLength(res.body.data.statusHistory.length);
    await patch('nope').expect(400);
  });

  it('adds notes newest first', async () => {
    const add = (body: string) =>
      request(app.getHttpServer())
        .post(`${API}/admin/leads/${ids[2]}/notes`)
        .set('Authorization', `Bearer ${owner}`)
        .send({ body });
    await add('First call done').expect(201);
    const res = await add('Sent proposal').expect(201);
    const notes = res.body.data.notes as { body: string }[];
    expect(notes.map((n) => n.body)).toEqual(['Sent proposal', 'First call done']);
    expect(res.body.data.notes[0].by).toMatchObject({ name: 'Owner' });
    await add('   ').expect(400);
    const list = await get('/admin/leads?status=won').expect(200);
    expect(list.body.data[0].notesCount).toBe(2);
  });

  it('404s on unknown id and 400s on a malformed one', async () => {
    const res = await get('/admin/leads/64b7f0000000000000000000').expect(404);
    expect(res.body.error.code).toBe('LEAD_NOT_FOUND');
    await get('/admin/leads/not-an-id').expect(400);
  });

  it('only the owner can delete', async () => {
    const del = (token: string) =>
      request(app.getHttpServer())
        .delete(`${API}/admin/leads/${ids[0]}`)
        .set('Authorization', `Bearer ${token}`);
    expect((await del(editor).expect(403)).body.error.code).toBe('FORBIDDEN');
    await del(owner).expect(200);
    await get(`/admin/leads/${ids[0]}`).expect(404);
  });
});
