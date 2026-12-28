/**
 * Single source of truth for backend enums.
 * Mirrored in frontend/src/constants/enums.ts: change both together.
 */
export const PROJECT_TYPES = ['website', 'saas', 'mobile', 'ai', 'other', 'unsure'] as const;
export type ProjectType = (typeof PROJECT_TYPES)[number];

export const BUDGET_TIERS = ['xs', 's', 'm', 'l', 'unsure'] as const;
export type BudgetTier = (typeof BUDGET_TIERS)[number];

export const CURRENCIES = ['INR', 'USD'] as const;
export type Currency = (typeof CURRENCIES)[number];

export const LEAD_STATUSES = [
  'new',
  'contacted',
  'call_booked',
  'proposal_sent',
  'won',
  'lost',
] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const LEAD_SCORES = ['hot', 'warm', 'cold'] as const;
export type LeadScore = (typeof LEAD_SCORES)[number];

export const ROLES = ['owner', 'editor'] as const;
export type Role = (typeof ROLES)[number];

export const PUBLISH_STATUSES = ['draft', 'published'] as const;
export type PublishStatus = (typeof PUBLISH_STATUSES)[number];

/** Work / case-study categories (subset of ProjectType without "unsure"/"other"). */
export const WORK_TYPES = ['website', 'saas', 'mobile', 'ai'] as const;
export type WorkType = (typeof WORK_TYPES)[number];

export const AVAILABILITY_STATUSES = ['open', 'limited', 'booked'] as const;
export type AvailabilityStatus = (typeof AVAILABILITY_STATUSES)[number];

export const LAB_STATUSES = ['live', 'wip', 'archived'] as const;
export type LabStatus = (typeof LAB_STATUSES)[number];

export const BOOKING_STATUSES = ['scheduled', 'cancelled', 'rescheduled'] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const FAQ_PAGES = ['home', 'services', 'process', 'start'] as const;
export type FaqPage = (typeof FAQ_PAGES)[number];

export const TECH_CATEGORIES = ['frontend', 'backend', 'mobile', 'ai', 'infra', 'tools'] as const;
export type TechCategory = (typeof TECH_CATEGORIES)[number];

export const SHIP_LOG_TAGS = ['project', 'release', 'writing', 'lab'] as const;
export type ShipLogTag = (typeof SHIP_LOG_TAGS)[number];

export const PLAN_PERIODS = ['project', 'month'] as const;
export type PlanPeriod = (typeof PLAN_PERIODS)[number];
