import type { INestApplicationContext } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { getModelToken } from '@nestjs/mongoose';
import type { Model } from 'mongoose';

import { Admin } from '@/modules/admins/schemas/admin.schema';
import { AuthService } from '@/modules/auth/auth.service';

/**
 * Creates the owner admin from OWNER_EMAIL / OWNER_PASSWORD. Idempotent:
 * running it again never duplicates the admin, and keeps the existing password
 * unless resetPassword is true (`npm run seed:owner -- --reset-password`).
 */
export async function seedOwner(
  app: INestApplicationContext,
  resetPassword = false,
): Promise<void> {
  const config = app.get(ConfigService);
  const email = config.get<string>('auth.ownerEmail', '').toLowerCase().trim();
  const password = config.get<string>('auth.ownerPassword', '');
  if (!email || !password) throw new Error('Set OWNER_EMAIL and OWNER_PASSWORD in .env first');
  if (password.length < 10) throw new Error('OWNER_PASSWORD must be at least 10 characters');

  const admins = app.get<Model<Admin>>(getModelToken(Admin.name));
  const passwordHash = await AuthService.hashPassword(password);
  const res = await admins.updateOne(
    { email },
    {
      $set: { role: 'owner', ...(resetPassword ? { passwordHash, sessions: [] } : {}) },
      $setOnInsert: { email, name: 'Owner', ...(resetPassword ? {} : { passwordHash }) },
    },
    { upsert: true },
  );
  console.log(
    res.upsertedCount
      ? `Owner created: ${email}`
      : `Owner already exists: ${email}${resetPassword ? ' (password reset)' : ''}`,
  );
}
