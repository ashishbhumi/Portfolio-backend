import type { MailMessage, MailProvider } from './mail.types';

/** Production: https://resend.com/docs/api-reference/emails/send-email */
export class ResendMailProvider implements MailProvider {
  readonly name = 'resend';

  constructor(private readonly apiKey: string) {}

  async send(message: MailMessage & { from: string }): Promise<void> {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: message.from,
        to: [message.to],
        subject: message.subject,
        html: message.html,
        text: message.text,
        reply_to: message.replyTo,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`Resend responded ${res.status}: ${body.slice(0, 200)}`);
    }
  }
}
