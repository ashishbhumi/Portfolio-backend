export interface MailMessage {
  to: string;
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
}

/** Any email vendor implements this. Swap Resend for SES/Postmark in one place. */
export interface MailProvider {
  readonly name: string;
  send(message: MailMessage & { from: string }): Promise<void>;
}

export const MAIL_PROVIDER = Symbol('MAIL_PROVIDER');
