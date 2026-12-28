import type { INestApplicationContext } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import type { Model } from 'mongoose';

import { Faq } from '@/modules/faqs/schemas/faq.schema';
import { LabProject } from '@/modules/lab-projects/schemas/lab-project.schema';
import { Plan } from '@/modules/plans/schemas/plan.schema';
import { readMinutes } from '@/modules/posts/read-minutes.util';
import { Post } from '@/modules/posts/schemas/post.schema';
import { Project } from '@/modules/projects/schemas/project.schema';
import { Service } from '@/modules/services/schemas/service.schema';
import { SettingsService } from '@/modules/settings/settings.service';
import { ShipLog } from '@/modules/ship-logs/schemas/ship-log.schema';
import { Technology } from '@/modules/technologies/schemas/technology.schema';
import { Testimonial } from '@/modules/testimonials/schemas/testimonial.schema';

import { FAQS } from './data/faqs';
import { LAB_PROJECTS } from './data/lab-projects';
import { POSTS } from './data/posts';
import { PROJECTS } from './data/projects';
import { PLANS, SERVICES } from './data/services';
import { SHIP_LOGS } from './data/ship-logs';
import { NOT_FEATURED_CATEGORIES, TECHNOLOGIES } from './data/technologies';
import { TESTIMONIALS } from './data/testimonials';

/**
 * Idempotent: each item is upserted by a natural key.
 * By default existing documents are left alone ($setOnInsert), so admin edits survive a re-run.
 * `--reset` overwrites the seeded fields with the design content again.
 */
export async function seedContent(app: INestApplicationContext, reset = false): Promise<void> {
  const model = <T>(name: string) => app.get<Model<T>>(getModelToken(name));
  const op = reset ? '$set' : '$setOnInsert';
  const counts: Record<string, number> = {};

  async function upsert<T>(m: Model<T>, label: string, items: { filter: object; doc: object }[]) {
    if (!items.length) return;
    const res = await m.bulkWrite(
      items.map(({ filter, doc }) => ({
        updateOne: { filter, update: { [op]: doc }, upsert: true },
      })) as Parameters<Model<T>['bulkWrite']>[0],
    );
    counts[label] = res.upsertedCount + (reset ? res.modifiedCount : 0);
  }

  // Settings singleton (created with defaults on first read).
  await app.get(SettingsService).get();

  // Testimonials first: projects link to them.
  const testimonials = model<Testimonial>(Testimonial.name);
  await upsert(
    testimonials,
    'testimonials',
    TESTIMONIALS.map(({ key: _key, ...t }, order) => ({
      filter: { name: t.name, company: t.company },
      doc: { ...t, order, rating: 5, published: true },
    })),
  );
  const tIds = new Map<string, unknown>();
  for (const t of TESTIMONIALS) {
    const found = await testimonials
      .findOne({ name: t.name, company: t.company }, { _id: 1 })
      .lean();
    if (found) tIds.set(t.key, found._id);
  }

  const now = new Date();
  await upsert(
    model<Project>(Project.name),
    'projects',
    PROJECTS.map((p, order) => {
      const { testimonial, ...rest } = p as typeof p & { testimonial?: string };
      return {
        filter: { slug: p.slug },
        doc: {
          ...rest,
          order,
          testimonialId: testimonial ? (tIds.get(testimonial) ?? null) : null,
          status: 'published',
          publishedAt: now,
        },
      };
    }),
  );

  await upsert(
    model<Service>(Service.name),
    'services',
    SERVICES.map((s, order) => ({
      filter: { slug: s.slug },
      doc: { ...s, order, published: true },
    })),
  );
  await upsert(
    model<Plan>(Plan.name),
    'plans',
    PLANS.map((p, order) => ({ filter: { slug: p.slug }, doc: { ...p, order, published: true } })),
  );

  await upsert(
    model<Faq>(Faq.name),
    'faqs',
    FAQS.flatMap(({ page, items }) =>
      items.map((f, order) => ({
        filter: { page, question: f.question },
        doc: { ...f, page, order, published: true },
      })),
    ),
  );

  await upsert(
    model<Technology>(Technology.name),
    'technologies',
    Object.entries(TECHNOLOGIES).flatMap(([category, names]) =>
      names.map((name, order) => ({
        filter: { name },
        doc: {
          name,
          category,
          order,
          featured: !NOT_FEATURED_CATEGORIES.includes(category as never),
        },
      })),
    ),
  );

  await upsert(
    model<ShipLog>(ShipLog.name),
    'shipLogs',
    SHIP_LOGS.map((s) => ({
      filter: { title: s.title, date: new Date(s.date) },
      doc: { ...s, date: new Date(s.date), link: null, published: true },
    })),
  );

  await upsert(
    model<Post>(Post.name),
    'posts',
    POSTS.map((p) => ({
      filter: { slug: p.slug },
      doc: {
        ...p,
        publishedAt: new Date(p.publishedAt),
        readMinutes: readMinutes(p.body),
        status: 'published',
        cover: null,
      },
    })),
  );

  await upsert(
    model<LabProject>(LabProject.name),
    'labProjects',
    LAB_PROJECTS.map((l, order) => ({
      filter: { slug: l.slug },
      doc: { ...l, order, repoUrl: null, liveUrl: null, published: true },
    })),
  );

  const summary = Object.entries(counts)
    .map(([k, v]) => `${k} ${v}`)
    .join(', ');
  console.log(`Content seeded (${reset ? 'reset' : 'new only'}): ${summary}`);
}
