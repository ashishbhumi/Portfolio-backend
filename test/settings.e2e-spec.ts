import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';

import { seedAdmins } from './utils/auth';
import { API, createTestApp } from './utils/create-test-app';

describe('Settings (e2e)', () => {
  let app: NestExpressApplication;
  let owner: string;
  let editor: string;

  beforeAll(async () => {
    app = await createTestApp();
    ({ owner, editor } = await seedAdmins(app));
  });
  afterAll(() => app.close());

  const patch = (body: object, token = owner) =>
    request(app.getHttpServer())
      .patch(`${API}/admin/settings`)
      .set('Authorization', `Bearer ${token}`)
      .send(body);

  it('creates defaults on first public read', async () => {
    const res = await request(app.getHttpServer()).get(`${API}/settings/public`).expect(200);
    expect(res.body.data).toMatchObject({
      availability: { status: expect.any(String) },
      contact: { timezone: 'Asia/Kolkata' },
      priceBands: { INR: expect.any(Array), USD: expect.any(Array) },
      seo: { title: expect.any(String) },
    });
    expect(res.body.data._id).toBeUndefined();
    expect(res.body.data.priceBands.INR[0]).toEqual({ tier: 'xs', label: 'Under ₹50k' });
  });

  it('merges a partial section and shows it publicly', async () => {
    const before = (await request(app.getHttpServer()).get(`${API}/settings/public`)).body.data;
    await patch({
      availability: { status: 'booked' },
      contact: { whatsapp: '919876543210' },
    }).expect(200);
    const after = (await request(app.getHttpServer()).get(`${API}/settings/public`).expect(200))
      .body.data;
    expect(after.availability.status).toBe('booked');
    expect(after.availability.nextSlot).toBe(before.availability.nextSlot);
    expect(after.contact.whatsapp).toBe('919876543210');
    expect(after.contact.email).toBe(before.contact.email);
  });

  it('clears a nullable field with ""', async () => {
    const res = await patch({ availability: { note: '' } }).expect(200);
    expect(res.body.data.availability.note).toBeNull();
  });

  it('validates input', async () => {
    const res = await patch({
      availability: { status: 'closed' },
      socials: { github: 'nope' },
    }).expect(400);
    expect(Object.keys(res.body.error.fields)).toEqual(
      expect.arrayContaining(['availability.status', 'socials.github']),
    );
    await patch({ secret: 1 }).expect(400);
  });

  it('editors can read but not change', async () => {
    await request(app.getHttpServer())
      .get(`${API}/admin/settings`)
      .set('Authorization', `Bearer ${editor}`)
      .expect(200);
    await patch({ availability: { status: 'open' } }, editor).expect(403);
  });
});
