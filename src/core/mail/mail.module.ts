import { Global, Logger, Module } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';

import { mailConfig } from '@/core/config';

import { ConsoleMailProvider } from './console-mail.provider';
import { MailService } from './mail.service';
import { MAIL_PROVIDER, type MailProvider } from './mail.types';
import { ResendMailProvider } from './resend-mail.provider';

@Global()
@Module({
  providers: [
    {
      provide: MAIL_PROVIDER,
      inject: [mailConfig.KEY],
      useFactory: (config: ConfigType<typeof mailConfig>): MailProvider => {
        if (config.resendApiKey) return new ResendMailProvider(config.resendApiKey);
        new Logger('Mail').warn('RESEND_API_KEY is empty: emails are printed to the console');
        return new ConsoleMailProvider();
      },
    },
    MailService,
  ],
  exports: [MailService],
})
export class MailModule {}
