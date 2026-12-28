import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

import { BUDGET_BANDS } from '@/common/constants/budget-bands';
import {
  AVAILABILITY_STATUSES,
  BUDGET_TIERS,
  type AvailabilityStatus,
  type BudgetTier,
} from '@/common/constants/enums';

/** The single settings document always has this id. */
export const SETTINGS_ID = 'site';

@Schema({ _id: false })
export class Availability {
  @Prop({ type: String, enum: AVAILABILITY_STATUSES, default: 'open' }) status: AvailabilityStatus;
  @Prop({ type: String, default: null, maxlength: 60 }) nextSlot: string | null;
  @Prop({ type: String, default: null, maxlength: 160 }) note: string | null;
}

@Schema({ _id: false })
export class SiteContact {
  @Prop({ type: String, required: true, lowercase: true, trim: true }) email: string;
  @Prop({ type: String, default: null }) whatsapp: string | null;
  @Prop({ type: String, default: null, maxlength: 80 }) location: string | null;
  @Prop({ type: String, default: 'Asia/Kolkata' }) timezone: string;
}

@Schema({ _id: false })
export class Socials {
  @Prop({ type: String, default: null }) github: string | null;
  @Prop({ type: String, default: null }) linkedin: string | null;
  @Prop({ type: String, default: null }) x: string | null;
  @Prop({ type: String, default: null }) dribbble: string | null;
  @Prop({ type: String, default: null }) youtube: string | null;
}

@Schema({ _id: false })
export class PriceBand {
  @Prop({ type: String, enum: BUDGET_TIERS, required: true }) tier: BudgetTier;
  @Prop({ type: String, required: true, maxlength: 40 }) label: string;
}
const PriceBandSchema = SchemaFactory.createForClass(PriceBand);

@Schema({ _id: false })
export class PriceBands {
  @Prop({ type: [PriceBandSchema], default: () => BUDGET_BANDS.INR }) INR: PriceBand[];
  @Prop({ type: [PriceBandSchema], default: () => BUDGET_BANDS.USD }) USD: PriceBand[];
}

@Schema({ _id: false })
export class Seo {
  @Prop({ type: String, required: true, maxlength: 70 }) title: string;
  @Prop({ type: String, required: true, maxlength: 200 }) description: string;
  @Prop({ type: String, default: null }) ogImage: string | null;
}

@Schema({ collection: 'settings', timestamps: true, versionKey: false })
export class Settings {
  @Prop({ type: String, default: SETTINGS_ID }) _id: string;
  @Prop({ type: SchemaFactory.createForClass(Availability), default: () => ({}) })
  availability: Availability;
  @Prop({ type: SchemaFactory.createForClass(SiteContact), required: true }) contact: SiteContact;
  @Prop({ type: SchemaFactory.createForClass(Socials), default: () => ({}) }) socials: Socials;
  @Prop({ type: SchemaFactory.createForClass(PriceBands), default: () => ({}) })
  priceBands: PriceBands;
  @Prop({ type: SchemaFactory.createForClass(Seo), required: true }) seo: Seo;

  createdAt?: Date;
  updatedAt?: Date;
}

export const SettingsSchema = SchemaFactory.createForClass(Settings);

/** Values used the first time settings are read (also what `npm run seed` writes). */
export const DEFAULT_SETTINGS: Omit<Settings, '_id' | 'createdAt' | 'updatedAt'> = {
  availability: { status: 'limited', nextSlot: 'Feb 2027', note: '2 slots left this quarter' },
  contact: {
    email: 'hello@yourname.dev',
    whatsapp: null,
    location: 'India · working worldwide',
    timezone: 'Asia/Kolkata',
  },
  socials: { github: null, linkedin: null, x: null, dribbble: null, youtube: null },
  priceBands: { INR: BUDGET_BANDS.INR, USD: BUDGET_BANDS.USD },
  seo: {
    title: 'Freelance developer — websites, SaaS, mobile and AI',
    description:
      'Independent developer in India building fast websites, SaaS products, mobile apps and AI features for founders in India and abroad.',
    ogImage: null,
  },
};
