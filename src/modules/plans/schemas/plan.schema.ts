import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

import { PLAN_PERIODS, type PlanPeriod } from '@/common/constants/enums';

@Schema({ collection: 'plans', timestamps: true, versionKey: false })
export class Plan {
  @Prop({ type: String, required: true, unique: true, lowercase: true, trim: true }) slug: string;
  @Prop({ type: String, required: true, trim: true, maxlength: 60 }) name: string;
  @Prop({ type: String, default: '', maxlength: 160 }) tagline: string;
  /** Integer paise. */
  @Prop({ type: Number, required: true, min: 0 }) priceInr: number;
  /** Whole dollars. */
  @Prop({ type: Number, required: true, min: 0 }) priceUsd: number;
  @Prop({ type: String, enum: PLAN_PERIODS, default: 'project' }) period: PlanPeriod;
  @Prop({ type: String, default: '', maxlength: 20 }) pricePrefix: string;
  /** Small line under the price, e.g. "fixed · 4–8 weeks". */
  @Prop({ type: String, default: '', maxlength: 60 }) priceNote: string;
  @Prop({ type: [String], default: [] }) features: string[];
  @Prop({ type: Boolean, default: false }) highlighted: boolean;
  @Prop({ type: String, default: 'Start a project', maxlength: 40 }) ctaLabel: string;
  @Prop({ type: Number, default: 0 }) order: number;
  @Prop({ type: Boolean, default: true }) published: boolean;
}

export const PlanSchema = SchemaFactory.createForClass(Plan);
PlanSchema.index({ published: 1, order: 1 });
