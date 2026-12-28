import type { ShipLogTag } from '@/common/constants/enums';

/** Home "Always shipping" log + lab.html experiments. */
export const SHIP_LOGS: {
  date: string;
  title: string;
  version: string | null;
  note: string;
  tag: ShipLogTag;
}[] = [
  {
    date: '2026-12-04',
    title: 'Ledgerly AI',
    version: 'v2.3',
    note: 'Answers now cite their sources. Reports of wrong answers fell 63%.',
    tag: 'release',
  },
  {
    date: '2026-11-21',
    title: 'Fleetpilot',
    version: 'v1.8',
    note: 'Live route map over WebSockets for 400+ drivers.',
    tag: 'release',
  },
  {
    date: '2026-11-18',
    title: 'How I scope an MVP in one week',
    version: null,
    note: 'New post: the five-day scope week and the one-page document that comes out of it.',
    tag: 'writing',
  },
  {
    date: '2026-11-09',
    title: 'Kinfit',
    version: '1.4.0',
    note: 'Offline workouts and Apple Health sync.',
    tag: 'release',
  },
  {
    date: '2026-10-28',
    title: 'Lab',
    version: 'open source',
    note: 'Released a Next.js + MongoDB starter for SaaS MVPs.',
    tag: 'lab',
  },
  {
    date: '2026-12-01',
    title: 'Voice notes to tasks',
    version: 'experiment',
    note: 'Hindi + English voice memo in, structured to-do list out. Works surprisingly well.',
    tag: 'lab',
  },
  {
    date: '2026-11-01',
    title: 'Offline-first order app',
    version: 'prototype',
    note: 'For field sales in low-network areas. Syncs when back online.',
    tag: 'lab',
  },
  {
    date: '2026-10-01',
    title: 'Invoice reader',
    version: 'experiment',
    note: 'Reads GST invoices from photos and fills a spreadsheet. 94% field accuracy.',
    tag: 'lab',
  },
  {
    date: '2026-09-01',
    title: 'Edge-rendered portfolio',
    version: 'shipped',
    note: 'This site. Sub-second loads on a ₹12k Android phone.',
    tag: 'project',
  },
];
