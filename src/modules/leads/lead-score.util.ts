import type { BudgetTier, LeadScore } from '@/common/constants/enums';

/**
 * How promising a lead is, from the budget band (+ message for "unsure").
 *   m / l               → hot
 *   s, unsure + message → warm
 *   anything else       → cold
 */
export function scoreLead(tier: BudgetTier, message?: string | null): LeadScore {
  if (tier === 'm' || tier === 'l') return 'hot';
  if (tier === 's') return 'warm';
  if (tier === 'unsure' && message && message.trim().length > 0) return 'warm';
  return 'cold';
}
