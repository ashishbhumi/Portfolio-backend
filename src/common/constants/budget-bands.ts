import type { BudgetTier, Currency } from './enums';

export interface BudgetBand {
  tier: BudgetTier;
  label: string;
}

/** Default bands. Admin can override labels in settings.priceBands. */
export const BUDGET_BANDS: Record<Currency, BudgetBand[]> = {
  INR: [
    { tier: 'xs', label: 'Under ₹50k' },
    { tier: 's', label: '₹50k – ₹2L' },
    { tier: 'm', label: '₹2L – ₹5L' },
    { tier: 'l', label: '₹5L+' },
    { tier: 'unsure', label: 'Not sure yet' },
  ],
  USD: [
    { tier: 'xs', label: 'Under $5k' },
    { tier: 's', label: '$5k – $15k' },
    { tier: 'm', label: '$15k – $30k' },
    { tier: 'l', label: '$30k+' },
    { tier: 'unsure', label: 'Not sure yet' },
  ],
};

/** Rough midpoint of each band in paise, used for the dashboard pipeline value. */
export const BUDGET_TIER_MIDPOINT_PAISE: Record<BudgetTier, number> = {
  xs: 35_000_00,
  s: 1_25_000_00,
  m: 3_50_000_00,
  l: 7_50_000_00,
  unsure: 0,
};

/** Rough midpoint of each USD band in whole dollars. */
export const BUDGET_TIER_MIDPOINT_USD: Record<BudgetTier, number> = {
  xs: 2_500,
  s: 10_000,
  m: 22_500,
  l: 40_000,
  unsure: 0,
};

/** Fixed rate for the dashboard's pipeline value (not for invoicing). */
export const USD_TO_INR = 85;
