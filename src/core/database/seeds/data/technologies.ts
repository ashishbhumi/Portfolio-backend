import type { TechCategory } from '@/common/constants/enums';

/** The stack from services.html (featured = shown in the home "Stack" strip). */
export const TECHNOLOGIES: Record<TechCategory, string[]> = {
  frontend: ['Next.js', 'React', 'TypeScript', 'Tailwind', 'Framer Motion'],
  backend: ['Node.js', 'NestJS', 'Express', 'GraphQL', 'REST'],
  mobile: ['React Native', 'Expo', 'Swift'],
  ai: ['Claude API', 'OpenAI', 'Vercel AI SDK', 'Atlas Vector Search'],
  infra: ['MongoDB', 'Redis', 'AWS Mumbai', 'Vercel', 'Docker'],
  tools: ['Razorpay', 'UPI', 'Stripe', 'WhatsApp Cloud API', 'MSG91'],
};

/** Not on the home strip (it shows everything but payments). */
export const NOT_FEATURED_CATEGORIES: TechCategory[] = ['tools'];
