/**
 * Seed runner (works in dev and in the production image, no ts-node needed):
 *   npm run seed:owner      → owner admin from env
 *   npm run seed            → site content from the designs (idempotent upserts)
 *   npm run seed:demo-leads → ~25 sample leads + bookings for the dashboard
 */
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

import { AppModule } from '@/app.module';

import { seedContent } from './seed-content';
import { seedDemoLeads } from './seed-demo-leads';
import { seedOwner } from './seed-owner';

type Task = 'owner' | 'content' | 'demo-leads';
const TASKS: Task[] = ['owner', 'content', 'demo-leads'];

async function main(): Promise<void> {
  const task = (process.argv[2] ?? 'content') as Task;
  if (!TASKS.includes(task))
    throw new Error(`Unknown seed "${task}". Use one of: ${TASKS.join(', ')}`);

  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['warn', 'error'] });
  try {
    if (task === 'owner') await seedOwner(app, process.argv.includes('--reset-password'));
    if (task === 'content') await seedContent(app, process.argv.includes('--reset'));
    if (task === 'demo-leads') await seedDemoLeads(app, process.argv.includes('--reset'));
  } finally {
    await app.close();
  }
}

main().catch((err: unknown) => {
  new Logger('Seed').error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
