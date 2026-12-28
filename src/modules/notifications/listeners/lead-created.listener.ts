import { Inject, Injectable, Logger } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { OnEvent } from '@nestjs/event-emitter';

import { mailConfig } from '@/core/config';
import { MailService } from '@/core/mail/mail.service';
import { LEAD_CREATED, LeadCreatedEvent } from '@/modules/leads/events/lead-created.event';

import { leadAlertEmail } from '../templates/lead-alert';
import { leadConfirmationEmail } from '../templates/lead-confirmation';

/**
 * Sends the owner alert + client confirmation after a lead is saved.
 * Runs async, after the HTTP response. Each email fails independently and
 * never affects the lead (it's already stored).
 */
@Injectable()
export class LeadCreatedListener {
  private readonly logger = new Logger(LeadCreatedListener.name);

  constructor(
    private readonly mail: MailService,
    @Inject(mailConfig.KEY) private readonly config: ConfigType<typeof mailConfig>,
  ) {}

  @OnEvent(LEAD_CREATED, { async: true, promisify: true })
  async handle({ lead }: LeadCreatedEvent): Promise<void> {
    const jobs: Promise<void>[] = [
      this.mail.send(
        leadConfirmationEmail(lead, {
          siteUrl: this.config.siteUrl,
          replyTo: this.config.ownerEmail || undefined,
        }),
      ),
    ];
    if (this.config.ownerEmail) {
      jobs.push(
        this.mail.send(
          leadAlertEmail(lead, {
            to: this.config.ownerEmail,
            adminUrl: `${this.config.siteUrl}/admin/leads?lead=${lead._id.toString()}`,
          }),
        ),
      );
    } else {
      this.logger.warn('OWNER_EMAIL is empty: no new-lead alert sent');
    }

    const results = await Promise.allSettled(jobs);
    results.forEach((r) => {
      if (r.status === 'rejected') {
        this.logger.error(`Email for ${lead.reference} failed: ${(r.reason as Error).message}`);
      }
    });
  }
}
