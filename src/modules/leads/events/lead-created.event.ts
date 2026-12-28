import type { Lean } from '@/common/repositories/base.repository';

import type { Lead } from '../schemas/lead.schema';

export const LEAD_CREATED = 'lead.created';

export class LeadCreatedEvent {
  constructor(public readonly lead: Lean<Lead>) {}
}
