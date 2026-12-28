import type { LabStatus } from '@/common/constants/enums';

/** Open source & side projects from lab.html. Beta → wip. */
export const LAB_PROJECTS: {
  slug: string;
  name: string;
  description: string;
  stars: number;
  tags: string[];
  status: LabStatus;
  year: number | null;
}[] = [
  {
    slug: 'inr-format',
    name: 'inr-format',
    description:
      'Format numbers the Indian way: ₹1,25,000, 1.2 L, 3.4 Cr. Tiny, zero dependencies, works in Node and the browser.',
    stars: 1200,
    tags: ['npm', 'open-source'],
    status: 'live',
    year: 2025,
  },
  {
    slug: 'rag-kit',
    name: 'rag-kit',
    description:
      'A small starter for document Q&A with citations, built on the Claude API and MongoDB Atlas vector search.',
    stars: 640,
    tags: ['typescript', 'ai', 'open-source'],
    status: 'wip',
    year: 2026,
  },
  {
    slug: 'ship-template',
    name: 'ship-template',
    description:
      'The starter I use for every SaaS: auth, billing with Razorpay and Stripe, admin panel, emails and a clean folder layout.',
    stars: 2300,
    tags: ['next.js', 'open-source'],
    status: 'live',
    year: 2026,
  },
  {
    slug: 'gst-calc',
    name: 'gst-calc',
    description:
      'A pocket GST calculator for small shop owners. 50k installs, then retired when the government app caught up.',
    stars: 0,
    tags: ['react-native'],
    status: 'archived',
    year: 2019,
  },
];
