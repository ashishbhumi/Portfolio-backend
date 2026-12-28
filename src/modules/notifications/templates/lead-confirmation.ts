import type { Lean } from '@/common/repositories/base.repository';
import { escapeHtml } from '@/common/utils/html';
import type { MailMessage } from '@/core/mail/mail.types';
import type { Lead } from '@/modules/leads/schemas/lead.schema';

import { emailLayout } from './layout';

/** To the client: proof it arrived, the reference, and what happens next. */
export function leadConfirmationEmail(
  lead: Lean<Lead>,
  opts: { siteUrl: string; replyTo?: string },
): MailMessage {
  const firstName = lead.contact.name.split(/\s+/)[0] ?? lead.contact.name;
  const body = `
    <h1 style="font-size:22px;margin:4px 0 12px">Thanks, ${escapeHtml(firstName)}. Your brief is in.</h1>
    <p>Your reference is <strong><code>${escapeHtml(lead.reference)}</code></strong>. Mention it in any reply.</p>
    <ol style="padding-left:18px;margin:16px 0">
      <li>I read every brief personally, usually within one working day (IST).</li>
      <li>If it's a fit, I'll suggest a free 20-minute call to understand the details.</li>
      <li>After the call you get a written proposal with scope, timeline and a fixed price.</li>
    </ol>
    <p>Want to skip ahead? <a href="${escapeHtml(opts.siteUrl)}/start?ref=${encodeURIComponent(lead.reference)}">Book a call</a> right away.</p>
    <p style="color:#6b6660;font-size:13px;margin-top:24px">You received this because you sent a project brief on ${escapeHtml(opts.siteUrl.replace(/^https?:\/\//, ''))}. Reply to this email if you'd like your details deleted.</p>`;
  return {
    to: lead.contact.email,
    subject: `Got your brief · ${lead.reference}`,
    html: emailLayout('Brief received', body),
    text: `Thanks ${firstName}, your brief is in. Reference: ${lead.reference}. I'll reply within one working day.`,
    replyTo: opts.replyTo,
  };
}
