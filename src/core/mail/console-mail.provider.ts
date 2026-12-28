import { Logger } from '@nestjs/common';

import type { MailMessage, MailProvider } from './mail.types';

/** Development: prints emails instead of sending them. */
export class ConsoleMailProvider implements MailProvider {
  readonly name = 'console';
  private readonly logger = new Logger('Mail');

  send(message: MailMessage & { from: string }): Promise<void> {
    const preview = (message.text ?? message.html.replace(/<[^>]+>/g, ' '))
      .replace(/\s+/g, ' ')
      .trim();
    this.logger.log(
      `\n  ✉  to: ${message.to}\n     subject: ${message.subject}\n     ${preview.slice(0, 400)}${preview.length > 400 ? '…' : ''}`,
    );
    return Promise.resolve();
  }
}
