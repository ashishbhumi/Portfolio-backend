import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';

import { seedAdmins } from './utils/auth';
import { API, createTestApp } from './utils/create-test-app';
import { pluck } from './utils/pluck';

describe('Content (e2e)', () => {
  let app: NestExpressApplication;
  let owner: string;

  beforeAll(async () => {
    app = await createTestApp();
    ({ owner } = await seedAdmins(app));
  });
  afterAll(() => app.close());

  const http = () => request(app.getHttpServer());
  const admin = {
    get: (url: string) => http().get(`${API}${url}`).set('Authorization', `Bearer ${owner}`),
    post: (url: string, body: object) =>
      http().post(`${API}${url}`).set('Authorization', `Bearer ${owner}`).send(body),
    patch: (url: string, body: object) =>
      http().patch(`${API}${url}`).set('Authorization', `Bearer ${owner}`).send(body),
    del: (url: string) => http().delete(`${API}${url}`).set('Authorization', `Bearer ${owner}`),
  };
  const pub = (url: string) => http().get(`${API}${url}`);

  describe('projects', () => {
    const ids: string[] = [];
    let testimonialId: string;

    beforeAll(async () => {
      testimonialId = (
        await admin
          .post('/admin/testimonials', {
            quote: 'Shipped on time.',
            name: 'Asha',
            company: 'Fleetpilot',
          })
          .expect(201)
      ).body.data.id;
      for (const [i, title] of ['Fleetpilot', 'Ayurly', 'StayHopper'].entries()) {
        const res = await admin
          .post('/admin/projects', {
            title,
            type: i === 1 ? 'ai' : 'saas',
            year: 2026,
            summary: `${title} summary`,
            order: i,
            metrics: [{ value: '38%', label: 'faster' }],
            sections: { problem: 'P', approach: 'A', build: 'B', results: 'R' },
            ...(i === 0 && { testimonialId, featured: true }),
          })
          .expect(201);
        expect(res.body.data).toMatchObject({ status: 'draft', slug: title.toLowerCase() });
        ids.push(res.body.data.id);
      }
    });

    it('requires login for admin routes', async () => {
      await http().post(`${API}/admin/projects`).send({}).expect(401);
    });

    it('returns 409 on a duplicate slug', async () => {
      const res = await admin
        .post('/admin/projects', { title: 'Fleetpilot', type: 'saas', year: 2026, summary: 's' })
        .expect(409);
      expect(res.body.error.fields.slug).toBeDefined();
    });

    it('never shows drafts publicly', async () => {
      expect((await pub('/projects').expect(200)).body.data).toEqual([]);
      await pub('/projects/fleetpilot').expect(404);
    });

    it('publishes, filters, and orders public cards', async () => {
      for (const id of ids)
        await admin.patch(`/admin/projects/${id}/publish`, { published: true }).expect(200);
      const cards = (await pub('/projects').expect(200)).body.data;
      expect(pluck(cards, 'slug')).toEqual(['fleetpilot', 'ayurly', 'stayhopper']);
      expect(cards[0].sections).toBeUndefined();
      expect(cards[0].publishedAt).not.toBeNull();
      expect((await pub('/projects?type=ai').expect(200)).body.data).toHaveLength(1);
      expect((await pub('/projects?featured=true').expect(200)).body.data).toHaveLength(1);
    });

    it('detail has testimonial and a wrapping next', async () => {
      const first = (await pub('/projects/fleetpilot').expect(200)).body.data;
      expect(first.testimonial).toMatchObject({ name: 'Asha' });
      expect(first.next).toMatchObject({ slug: 'ayurly' });
      const last = (await pub('/projects/stayhopper').expect(200)).body.data;
      expect(last.next.slug).toBe('fleetpilot');
    });

    it('reorders with one call', async () => {
      const res = await admin
        .patch('/admin/projects/reorder', { ids: [ids[2], ids[0], ids[1]] })
        .expect(200);
      expect(pluck(res.body.data, 'slug')).toEqual(['stayhopper', 'fleetpilot', 'ayurly']);
      const cards = (await pub('/projects').expect(200)).body.data;
      expect(cards[0].slug).toBe('stayhopper');
    });

    it('merges a partial update and lists for admin', async () => {
      const res = await admin
        .patch(`/admin/projects/${ids[0]}`, { sections: { results: 'New results' } })
        .expect(200);
      expect(res.body.data.sections).toEqual({
        problem: 'P',
        approach: 'A',
        build: 'B',
        results: 'New results',
      });
      const list = await admin.get('/admin/projects?q=ayur').expect(200);
      expect(list.body.meta.total).toBe(1);
      await admin.patch(`/admin/projects/${ids[1]}/publish`, { published: false }).expect(200);
      expect((await admin.get('/admin/projects?status=draft').expect(200)).body.data).toHaveLength(
        1,
      );
      await pub('/projects/ayurly').expect(404);
    });
  });

  describe('posts', () => {
    it('computes readMinutes, hides drafts, finds related', async () => {
      const body = Array(450).fill('word').join(' ');
      const a = (
        await admin
          .post('/admin/posts', { title: 'Pricing in rupees', body, tags: ['pricing', 'india'] })
          .expect(201)
      ).body.data;
      expect(a.readMinutes).toBe(3);
      const b = (
        await admin
          .post('/admin/posts', { title: 'GST for freelancers', tags: ['india'] })
          .expect(201)
      ).body.data;
      await admin.post('/admin/posts', { title: 'Unrelated', tags: ['ai'] }).expect(201);

      expect((await pub('/posts').expect(200)).body.meta.total).toBe(0);
      await pub(`/posts/${a.slug}`).expect(404);

      await admin.patch(`/admin/posts/${a.id}/publish`, { published: true }).expect(200);
      await admin.patch(`/admin/posts/${b.id}/publish`, { published: true }).expect(200);

      const list = (await pub('/posts?limit=1').expect(200)).body;
      expect(list.meta).toMatchObject({ total: 2, limit: 1 });
      expect(list.data[0].body).toBeUndefined();
      const detail = (await pub(`/posts/${a.slug}`).expect(200)).body.data;
      expect(pluck(detail.related, 'slug')).toEqual([b.slug]);
      expect((await pub('/posts?tag=pricing').expect(200)).body.meta.total).toBe(1);

      const edited = await admin.patch(`/admin/posts/${a.id}`, { body: 'short' }).expect(200);
      expect(edited.body.data.readMinutes).toBe(1);
    });
  });

  describe('simple content', () => {
    const cases: [string, object, string][] = [
      [
        'faqs',
        { question: 'How do payments work?', answer: '50/30/20', page: 'process' },
        '/faqs?page=process',
      ],
      [
        'technologies',
        { name: 'NestJS', category: 'backend', featured: true },
        '/technologies?featured=true',
      ],
      [
        'ship-logs',
        { date: '2026-11-14', title: 'Shipped v2', tag: 'release' },
        '/ship-logs?limit=5',
      ],
      [
        'services',
        {
          slug: 'websites',
          title: 'Websites',
          summary: 'Fast sites',
          fromPriceInr: 4000000,
          fromPriceUsd: 600,
        },
        '/services',
      ],
      [
        'plans',
        {
          slug: 'mvp-sprint',
          name: 'MVP Sprint',
          priceInr: 20000000,
          priceUsd: 3000,
          period: 'project',
        },
        '/plans',
      ],
      [
        'lab-projects',
        { name: 'Rupee Format', description: 'Tiny lib', tags: ['npm'], status: 'live' },
        '/lab-projects?tag=npm',
      ],
      [
        'testimonials',
        { quote: 'Great', name: 'R', featured: true },
        '/testimonials?featured=true',
      ],
    ];

    it.each(cases)(
      '%s: public read without login, admin CRUD with login',
      async (route, body, publicUrl) => {
        await http().get(`${API}/admin/${route}`).expect(401);
        const created = (await admin.post(`/admin/${route}`, body).expect(201)).body.data;
        expect(created.id).toEqual(expect.any(String));
        const listed = (await pub(publicUrl).expect(200)).body.data as { id: string }[];
        expect(listed.map((x) => x.id)).toContain(created.id);
        expect((await admin.get(`/admin/${route}`).expect(200)).body.data.length).toBeGreaterThan(
          0,
        );
        await admin.get(`/admin/${route}/${created.id}`).expect(200);
        await admin.patch(`/admin/${route}/${created.id}`, { order: 3 }).expect((r) => {
          // ship logs have no order field → whitelisting rejects it
          expect([200, 400]).toContain(r.status);
        });
        await admin.del(`/admin/${route}/${created.id}`).expect(200);
        await admin.get(`/admin/${route}/${created.id}`).expect(404);
      },
    );

    it('validates bodies and enums', async () => {
      const res = await admin.post('/admin/faqs', { question: '', page: 'nope' }).expect(400);
      expect(Object.keys(res.body.error.fields)).toEqual(expect.arrayContaining(['question']));
      await pub('/ship-logs?limit=500').expect(400);
      await admin
        .post('/admin/services', {
          slug: 'Bad Slug',
          title: 't',
          summary: 's',
          fromPriceInr: 1,
          fromPriceUsd: 1,
        })
        .expect(400);
    });
  });
});
