import { Module } from '@nestjs/common';

import { LeadCreatedListener } from './listeners/lead-created.listener';

@Module({ providers: [LeadCreatedListener] })
export class NotificationsModule {}
