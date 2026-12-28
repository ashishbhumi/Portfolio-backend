import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';

import { seedContent } from '@/core/database/seeds/seed-content';

import { API, createTestApp } from './utils/create-test-app';
import { pluck } from './utils/pluck';

describe('npm run seed (content)', () => {
  let app: NestExpressApplication;
  const log = jest.spyOn(console, 'log').mockImplementation(() => undefined);

  beforeAll(async () => {
    app = await createTestApp();
    await seedContent(app);
    await seedContent(app); // idempotent
  });
  afterAll(async () => {
    log.mockRestore();
    await app.close();
  });

  const pub = (url: string) => request(app.getHttpServer()).get(`${API}${url}`).expect(200);

  it('is idempotent (second run inserts nothing)', () => {
    expect(log).toHaveBeenLastCalledWith(expect.stringMatching(/projects 0, .*posts 0/));
  });

  it('shows the 8 projects from work.html, in order', async () => {
    const { data } = (await pub('/projects')).body;
    expect(pluck(data, 'title')).toEqual([
      'Fleetpilot',
      'Ledgerly AI',
      'Kinfit',
      'ClinicDesk',
      'Northfield Studio',
      'Mandi Connect',
      'DocuMind',
      'Saffron & Co',
    ]);
    const fleet = (await pub('/projects/fleetpilot')).body.data;
    expect(fleet.sections.problem).toContain('400 drivers');
    expect(fleet.testimonial.name).toBe('Maya Chen');
    expect(fleet.next.slug).toBe('ledgerly-ai');
  });

  it('seeds services, plans, trust content, posts and lab', async () => {
    const services = (await pub('/services')).body.data;
    expect(pluck(services, 'fromPriceInr')).toEqual([4_000_000, 20_000_000, 25_000_000, 7_500_000]);
    expect(
      ((await pub('/plans')).body.data as { slug: string; highlighted: boolean }[]).find(
        (p) => p.highlighted,
      )?.slug,
    ).toBe('fixed-scope');
    expect((await pub('/faqs?page=process')).body.data).toHaveLength(8);
    expect((await pub('/faqs?page=home')).body.data).toHaveLength(6);
    expect((await pub('/testimonials?featured=true')).body.data).toHaveLength(3);
    expect((await pub('/technologies')).body.data.length).toBeGreaterThan(20);
    expect((await pub('/ship-logs?limit=4')).body.data[0].title).toBe('Ledgerly AI');
    const posts = (await pub('/posts')).body;
    expect(posts.meta.total).toBe(6);
    expect(posts.data[0]).toMatchObject({
      slug: 'how-i-scope-an-mvp-in-one-week',
      readMinutes: expect.any(Number),
    });
    expect(posts.data[0].readMinutes).toBeGreaterThanOrEqual(3); // ~800 words at 200 wpm
    expect((await pub('/lab-projects?status=live')).body.data).toHaveLength(2);
    expect((await pub('/settings/public')).body.data.availability.nextSlot).toBe('Feb 2027');
  });
});
