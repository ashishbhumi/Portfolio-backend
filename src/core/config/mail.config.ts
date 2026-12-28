import { registerAs } from '@nestjs/config';

export const mailConfig = registerAs('mail', () => ({
  resendApiKey: process.env.RESEND_API_KEY ?? '',
  from: process.env.MAIL_FROM ?? 'Portfolio <hello@example.com>',
  /** Where new-lead alerts go. */
  ownerEmail: process.env.OWNER_EMAIL ?? '',
  /** Used in email links, e.g. https://yourname.dev */
  siteUrl: (process.env.SITE_URL ?? 'http://localhost:5173').replace(/\/+$/, ''),
}));
