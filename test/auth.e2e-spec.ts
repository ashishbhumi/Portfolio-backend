import type { NestExpressApplication } from '@nestjs/platform-express';
import { generateSync } from 'otplib';
import request from 'supertest';

import { leadBody } from './factories/lead.factory';
import { createAdmin, login, OWNER } from './utils/auth';
import { API, clearDatabase, createTestApp } from './utils/create-test-app';

describe('Auth (e2e)', () => {
  let app: NestExpressApplication;
  const http = () => request(app.getHttpServer());

  beforeEach(async () => {
    app = await createTestApp();
    await clearDatabase(app);
    await createAdmin(app, { ...OWNER, role: 'owner' });
  });
  afterEach(() => app.close());

  it('logs in and sets an httpOnly, path-scoped refresh cookie', async () => {
    const res = await http().post(`${API}/auth/login`).send(OWNER).expect(200);
    expect(res.body.data).toMatchObject({
      expiresIn: 900,
      user: { email: OWNER.email, role: 'owner', twoFactorEnabled: false },
    });
    expect(res.body.data.user).not.toHaveProperty('passwordHash');
    expect(res.body.data.user).not.toHaveProperty('sessions');
    const cookie = String(res.headers['set-cookie']);
    expect(cookie).toMatch(/rt=.+HttpOnly/);
    expect(cookie).toContain('Path=/api/v1/auth');
    expect(cookie).toContain('SameSite=Strict');
  });

  it('rejects a wrong password without revealing which part was wrong', async () => {
    const wrongPass = await http()
      .post(`${API}/auth/login`)
      .send({ ...OWNER, password: 'nope' })
      .expect(401);
    const wrongEmail = await http()
      .post(`${API}/auth/login`)
      .send({ email: 'x@test.dev', password: 'nope' })
      .expect(401);
    expect(wrongPass.body.error).toEqual(wrongEmail.body.error);
    expect(wrongPass.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('protects routes by default and keeps public ones open', async () => {
    await http().get(`${API}/auth/me`).expect(401);
    await http().get(`${API}/auth/me`).set('Authorization', 'Bearer not.a.jwt').expect(401);
    await http().get(`${API}/health`).expect(200);
    await http().post(`${API}/leads`).send(leadBody()).expect(201);

    const { token } = await login(app, OWNER);
    const me = await http()
      .get(`${API}/auth/me`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(me.body.data).toMatchObject({ email: OWNER.email, name: 'Owner', role: 'owner' });
  });

  it('rotates refresh tokens and detects reuse', async () => {
    const { cookie } = await login(app, OWNER);

    const first = await http().post(`${API}/auth/refresh`).set('Cookie', cookie).expect(200);
    expect(first.body.data.accessToken).toBeTruthy();
    const rotated = String(first.headers['set-cookie']).match(/rt=[^;]+/)?.[0];
    expect(rotated).toBeTruthy();
    expect(rotated).not.toBe(cookie);

    // Reusing the old token = theft: rejected, and every session is revoked.
    await http().post(`${API}/auth/refresh`).set('Cookie', cookie).expect(401);
    await http().post(`${API}/auth/refresh`).set('Cookie', rotated!).expect(401);
  });

  it('logout revokes the refresh token', async () => {
    const { cookie } = await login(app, OWNER);
    await http().post(`${API}/auth/logout`).set('Cookie', cookie).expect(200);
    await http().post(`${API}/auth/refresh`).set('Cookie', cookie).expect(401);
    await http().post(`${API}/auth/refresh`).expect(401);
  });

  it('two-factor: setup → enable → login needs the code', async () => {
    const { token } = await login(app, OWNER);
    const auth = { Authorization: `Bearer ${token}` };

    const setup = await http().post(`${API}/auth/2fa/setup`).set(auth).expect(200);
    expect(setup.body.data.qrDataUrl).toMatch(/^data:image\/png;base64,/);
    const { secret } = setup.body.data as { secret: string };

    await http().post(`${API}/auth/2fa/enable`).set(auth).send({ code: '000000' }).expect(401);
    const enabled = await http()
      .post(`${API}/auth/2fa/enable`)
      .set(auth)
      .send({ code: generateSync({ secret }) })
      .expect(200);
    expect(enabled.body.data.twoFactorEnabled).toBe(true);

    const step1 = await http().post(`${API}/auth/login`).send(OWNER).expect(200);
    expect(step1.body.data).toEqual({ requires2fa: true, tempToken: expect.any(String) });
    expect(step1.headers['set-cookie']).toBeUndefined();

    const bad = await http()
      .post(`${API}/auth/2fa/verify`)
      .send({ tempToken: step1.body.data.tempToken, code: '123456' })
      .expect(401);
    expect(bad.body.error.code).toBe('INVALID_2FA_CODE');

    const step2 = await http()
      .post(`${API}/auth/2fa/verify`)
      .send({ tempToken: step1.body.data.tempToken, code: generateSync({ secret }) })
      .expect(200);
    expect(step2.body.data.accessToken).toBeTruthy();
    expect(String(step2.headers['set-cookie'])).toContain('rt=');
  });

  it('a temp 2FA token is not an access token', async () => {
    const { token } = await login(app, OWNER);
    const { secret } = (
      await http().post(`${API}/auth/2fa/setup`).set('Authorization', `Bearer ${token}`)
    ).body.data as { secret: string };
    await http()
      .post(`${API}/auth/2fa/enable`)
      .set('Authorization', `Bearer ${token}`)
      .send({ code: generateSync({ secret }) });
    const step1 = await http().post(`${API}/auth/login`).send(OWNER);
    await http()
      .get(`${API}/auth/me`)
      .set('Authorization', `Bearer ${step1.body.data.tempToken}`)
      .expect(401);
  });

  it('rate limits login to 5 per minute', async () => {
    for (let i = 0; i < 5; i++)
      await http()
        .post(`${API}/auth/login`)
        .send({ ...OWNER, password: 'x' });
    const res = await http().post(`${API}/auth/login`).send(OWNER).expect(429);
    expect(res.body.error.code).toBe('RATE_LIMITED');
  });
});
