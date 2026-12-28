import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';

import { seedAdmins } from './utils/auth';
import { API, createTestApp } from './utils/create-test-app';

const PNG = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.from('fake-png-body-for-tests'),
]);

describe('Uploads (e2e, local storage)', () => {
  let app: NestExpressApplication;
  let owner: string;

  beforeAll(async () => {
    app = await createTestApp();
    ({ owner } = await seedAdmins(app));
  });
  afterAll(() => app.close());

  const ask = (body: object) =>
    request(app.getHttpServer())
      .post(`${API}/admin/uploads`)
      .set('Authorization', `Bearer ${owner}`)
      .send(body);

  /** uploadUrl is absolute (http://localhost:4000/…); supertest needs the path. */
  const pathOf = (url: string) => new URL(url).pathname;

  it('requires auth', async () => {
    await request(app.getHttpServer()).post(`${API}/admin/uploads`).send({}).expect(401);
  });

  it('returns a signed URL; PUT stores the file; it is served at publicUrl', async () => {
    const res = await ask({
      fileName: 'My Cover.PNG',
      mimeType: 'image/png',
      size: PNG.length,
      folder: 'projects',
    }).expect(201);
    const t = res.body.data;
    expect(t).toMatchObject({ method: 'PUT', headers: { 'Content-Type': 'image/png' } });
    expect(t.key).toMatch(/^projects\/[0-9A-Z]{26}-my-cover\.png$/);
    expect(t.publicUrl).toBe(`http://localhost:4000/static/${t.key}`);

    const put = await request(app.getHttpServer())
      .put(pathOf(t.uploadUrl))
      .set('Content-Type', 'image/png')
      .send(PNG)
      .expect(200);
    expect(put.body.data).toMatchObject({ key: t.key, size: PNG.length });

    const file = await request(app.getHttpServer()).get(pathOf(t.publicUrl)).expect(200);
    expect(file.headers['content-type']).toBe('image/png');
  });

  it('rejects unsupported types with 415 and big files with 400', async () => {
    const bad = await ask({ fileName: 'x.svg', mimeType: 'image/svg+xml', size: 100 }).expect(415);
    expect(bad.body.error.code).toBe('UNSUPPORTED_FILE');
    const big = await ask({
      fileName: 'x.png',
      mimeType: 'image/png',
      size: 11 * 1024 * 1024,
    }).expect(400);
    expect(big.body.error.fields.size).toBeDefined();
  });

  it('rejects tampered tokens, wrong type, oversize and fake content', async () => {
    const t = (
      await ask({ fileName: 'a.png', mimeType: 'image/png', size: PNG.length }).expect(201)
    ).body.data;
    const path = pathOf(t.uploadUrl);
    const tampered = path.replace(/.$/, (c: string) => (c === 'a' ? 'b' : 'a'));
    expect(
      (
        await request(app.getHttpServer())
          .put(tampered)
          .set('Content-Type', 'image/png')
          .send(PNG)
          .expect(403)
      ).body.error.code,
    ).toBe('INVALID_SIGNATURE');
    await request(app.getHttpServer())
      .put(path)
      .set('Content-Type', 'image/jpeg')
      .send(PNG)
      .expect(415);
    await request(app.getHttpServer())
      .put(path)
      .set('Content-Type', 'image/png')
      .send(Buffer.concat([PNG, PNG]))
      .expect(413);
    await request(app.getHttpServer())
      .put(path)
      .set('Content-Type', 'image/png')
      .send(Buffer.alloc(PNG.length, 1))
      .expect(415);
  });
});
