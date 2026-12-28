import { BUDGET_BANDS } from '@/common/constants/budget-bands';
import type { Lean } from '@/common/repositories/base.repository';
import { escapeHtml } from '@/common/utils/html';
import type { MailMessage } from '@/core/mail/mail.types';
import type { Lead } from '@/modules/leads/schemas/lead.schema';

import { emailLayout, row } from './layout';

const SCORE_LABEL = { hot: '🔥 Hot', warm: '☀️ Warm', cold: '❄️ Cold' } as const;

export function budgetLabel(lead: Pick<Lead, 'brief'>): string {
  const { tier, currency } = lead.brief.budget;
  return BUDGET_BANDS[currency].find((b) => b.tier === tier)?.label ?? tier;
}

/** To the owner: everything needed to reply in one glance. */
export function leadAlertEmail(
  lead: Lean<Lead>,
  opts: { to: string; adminUrl: string },
): MailMessage {
  const phoneDigits = lead.contact.phone?.replace(/\D/g, '');
  const contactLinks = [
    `<a href="mailto:${escapeHtml(lead.contact.email)}">${escapeHtml(lead.contact.email)}</a>`,
    phoneDigits
      ? `<a href="https://wa.me/${phoneDigits}">WhatsApp ${escapeHtml(lead.contact.phone)}</a>`
      : '',
  ]
    .filter(Boolean)
    .join(' · ');

  const body = `
    <h1 style="font-size:22px;margin:4px 0 16px">${escapeHtml(lead.contact.name)}${lead.contact.company ? ` <span style="color:#6b6660;font-weight:400">· ${escapeHtml(lead.contact.company)}</span>` : ''}</h1>
    <table role="presentation" cellpadding="0" cellspacing="0" style="font-size:14px">
      ${row('Score', SCORE_LABEL[lead.score])}
      ${row('Needs', escapeHtml(lead.brief.projectTypes.join(', ')))}
      ${row('Budget', escapeHtml(budgetLabel(lead)))}
      ${row('Contact', contactLinks)}
      ${lead.source.utmSource || lead.source.referrer ? row('Source', escapeHtml(lead.source.utmSource ?? lead.source.referrer)) : ''}
      ${row('Reference', `<code>${escapeHtml(lead.reference)}</code>`)}
    </table>
    ${lead.brief.message ? `<blockquote style="margin:18px 0;padding:12px 16px;border-left:3px solid #c8321f;background:#faf8f6;white-space:pre-wrap">${escapeHtml(lead.brief.message)}</blockquote>` : ''}
    <p style="margin-top:22px"><a href="${escapeHtml(opts.adminUrl)}" style="display:inline-block;background:#c8321f;color:#fff;text-decoration:none;padding:10px 16px;border-radius:999px">Open in admin</a></p>`;

  return {
    to: opts.to,
    subject: `${SCORE_LABEL[lead.score]} lead · ${lead.contact.name} · ${budgetLabel(lead)}`,
    html: emailLayout('New brief', body),
    text: `${lead.contact.name} (${lead.contact.email}) · ${lead.brief.projectTypes.join(', ')} · ${budgetLabel(lead)}\n${lead.brief.message ?? ''}\n${opts.adminUrl}`,
    replyTo: lead.contact.email,
  };
}
