import { Inject, Injectable, Logger } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';

import { mailConfig } from '@/core/config';

import { MAIL_PROVIDER, type MailMessage, type MailProvider } from './mail.types';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(
    @Inject(MAIL_PROVIDER) private readonly provider: MailProvider,
    @Inject(mailConfig.KEY) private readonly config: ConfigType<typeof mailConfig>,
  ) {}

  async send(message: MailMessage): Promise<void> {
    await this.provider.send({ ...message, from: this.config.from });
    this.logger.debug(`Sent "${message.subject}" via ${this.provider.name}`);
  }
}
