import type { MailMessage, MailProvider } from '@/core/mail/mail.types';

/** Captures emails instead of sending them. */
export class FakeMailProvider implements MailProvider {
  readonly name = 'fake';
  readonly sent: (MailMessage & { from: string })[] = [];

  send(message: MailMessage & { from: string }): Promise<void> {
    this.sent.push(message);
    return Promise.resolve();
  }

  /** Waits until n emails arrived (listeners run after the response). */
  async waitFor(n: number, timeoutMs = 2000): Promise<void> {
    const started = Date.now();
    while (this.sent.length < n) {
      if (Date.now() - started > timeoutMs)
        throw new Error(`Expected ${n} emails, got ${this.sent.length}`);
      await new Promise((r) => setTimeout(r, 10));
    }
  }
}
