import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';

import { seedAdmins } from './utils/auth';
import { API, createTestApp } from './utils/create-test-app';

describe('Hardening (e2e)', () => {
  let app: NestExpressApplication;
  let owner: string;
  let editor: string;

  beforeAll(async () => {
    app = await createTestApp();
    ({ owner, editor } = await seedAdmins(app));
  });
  afterAll(() => app.close());

  const http = () => request(app.getHttpServer());
  const asOwner = (r: request.Test) => r.set('Authorization', `Bearer ${owner}`);

  describe('public cache', () => {
    it('serves repeat GETs from memory with a fresh envelope, and admin writes clear it', async () => {
      const first = await http().get(`${API}/faqs?page=home`).expect(200);
      expect(first.headers['x-cache']).toBe('MISS');
      const second = await http().get(`${API}/faqs?page=home`).expect(200);
      expect(second.headers['x-cache']).toBe('HIT');
      expect(second.body.requestId).not.toBe(first.body.requestId);

      await asOwner(http().post(`${API}/admin/faqs`))
        .send({ question: 'New?', answer: 'Yes', page: 'home' })
        .expect(201);
      const after = await http().get(`${API}/faqs?page=home`).expect(200);
      expect(after.headers['x-cache']).toBe('MISS');
      expect(after.body.data).toHaveLength(first.body.data.length + 1);
    });

    it('does not cache errors or admin reads', async () => {
      await http().get(`${API}/projects/nope`).expect(404);
      const again = await http().get(`${API}/projects/nope`).expect(404);
      expect(again.headers['x-cache']).toBe('MISS');
      const adminRead = await asOwner(http().get(`${API}/admin/faqs`)).expect(200);
      expect(adminRead.headers['x-cache']).toBeUndefined();
    });
  });

  describe('audit log', () => {
    it('records admin writes without the body; owner only', async () => {
      const created = await asOwner(http().post(`${API}/admin/technologies`))
        .send({ name: 'Bun', category: 'backend' })
        .expect(201);
      const id = created.body.data.id as string;
      await asOwner(http().patch(`${API}/admin/technologies/${id}`))
        .send({ featured: true })
        .expect(200);
      await asOwner(http().delete(`${API}/admin/technologies/${id}`)).expect(200);

      // writes are fire-and-forget: give the inserts a moment
      await new Promise((r) => setTimeout(r, 100));
      const res = await asOwner(http().get(`${API}/admin/audit-logs?entity=technologies`)).expect(
        200,
      );
      const entries = res.body.data as {
        action: string;
        entityId: string;
        admin: { name: string };
        requestId: string;
      }[];
      expect(entries.map((e) => e.action)).toEqual(['delete', 'update', 'create']);
      expect(
        entries.every((e) => e.entityId === id && e.admin.name === 'Owner' && e.requestId),
      ).toBe(true);
      expect(JSON.stringify(res.body)).not.toContain('Bun');

      await http()
        .get(`${API}/admin/audit-logs`)
        .set('Authorization', `Bearer ${editor}`)
        .expect(403);
    });
  });

  describe('input sanitising', () => {
    it('rejects Mongo operators in bodies', async () => {
      const res = await http()
        .post(`${API}/auth/login`)
        .send({ email: { $gt: '' }, password: { $ne: null } })
        .expect(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(res.body.error.fields.email).toBeDefined();
    });

    it('drops operator keys in queries', async () => {
      await asOwner(http().get(`${API}/admin/leads?status[$ne]=won`)).expect(400);
    });
  });
});
