import { getModelToken } from '@nestjs/mongoose';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { Model } from 'mongoose';
import request from 'supertest';

import type { Role } from '@/common/constants/enums';
import { Admin } from '@/modules/admins/schemas/admin.schema';
import { AuthService } from '@/modules/auth/auth.service';

import { API } from './create-test-app';

export const OWNER = { email: 'owner@test.dev', password: 'Owner#Pass2026' };
export const EDITOR = { email: 'editor@test.dev', password: 'Editor#Pass2026' };

export async function createAdmin(
  app: NestExpressApplication,
  { email, password, role, name }: { email: string; password: string; role: Role; name?: string },
) {
  const admins = app.get<Model<Admin>>(getModelToken(Admin.name));
  return admins.create({
    email,
    name: name ?? (role === 'owner' ? 'Owner' : 'Ed Itor'),
    role,
    passwordHash: await AuthService.hashPassword(password),
  });
}

/** Logs in and returns the bearer token + raw refresh cookie. */
export async function login(app: NestExpressApplication, who: { email: string; password: string }) {
  const res = await request(app.getHttpServer()).post(`${API}/auth/login`).send(who).expect(200);
  const cookie = ([] as string[])
    .concat(res.headers['set-cookie'] ?? [])
    .find((c) => c.startsWith('rt='));
  return {
    token: res.body.data.accessToken as string,
    cookie: cookie?.split(';')[0] ?? '',
    body: res.body,
  };
}

/** Owner + editor accounts and their tokens. */
export async function seedAdmins(app: NestExpressApplication) {
  await createAdmin(app, { ...OWNER, role: 'owner' });
  await createAdmin(app, { ...EDITOR, role: 'editor' });
  const owner = await login(app, OWNER);
  const editor = await login(app, EDITOR);
  return { owner: owner.token, editor: editor.token };
}
