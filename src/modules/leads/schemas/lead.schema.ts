import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types, type HydratedDocument } from 'mongoose';

import {
  BUDGET_TIERS,
  CURRENCIES,
  LEAD_SCORES,
  LEAD_STATUSES,
  PROJECT_TYPES,
  type BudgetTier,
  type Currency,
  type LeadScore,
  type LeadStatus,
  type ProjectType,
} from '@/common/constants/enums';

/** Leads are deleted automatically 24 months after creation (privacy). */
export const LEAD_RETENTION_MONTHS = 24;

@Schema({ _id: false })
export class Budget {
  @Prop({ type: String, enum: BUDGET_TIERS, required: true }) tier: BudgetTier;
  @Prop({ type: String, enum: CURRENCIES, required: true }) currency: Currency;
}

@Schema({ _id: false })
export class Brief {
  @Prop({ type: [String], enum: PROJECT_TYPES, required: true }) projectTypes: ProjectType[];
  @Prop({ type: Budget, required: true }) budget: Budget;
  @Prop({ type: String, default: null, maxlength: 2000 }) message: string | null;
  @Prop({ type: String, default: null, maxlength: 100 }) stage: string | null;
  @Prop({ type: String, default: null, maxlength: 100 }) timeline: string | null;
}

@Schema({ _id: false })
export class Contact {
  @Prop({ type: String, required: true, trim: true, maxlength: 100 }) name: string;
  @Prop({ type: String, required: true, trim: true, lowercase: true, maxlength: 254 })
  email: string;
  @Prop({ type: String, default: null }) phone: string | null;
  @Prop({ type: String, default: null, maxlength: 120 }) company: string | null;
  @Prop({ type: String, default: null, maxlength: 64 }) timezone: string | null;
}

@Schema({ _id: false })
export class Source {
  @Prop({ type: String, default: null }) utmSource: string | null;
  @Prop({ type: String, default: null }) utmMedium: string | null;
  @Prop({ type: String, default: null }) utmCampaign: string | null;
  @Prop({ type: String, default: null }) referrer: string | null;
  @Prop({ type: String, default: null }) landingPage: string | null;
}

@Schema({ _id: false })
export class ActorRef {
  @Prop({ type: Types.ObjectId, required: true }) id: Types.ObjectId;
  @Prop({ type: String, required: true }) name: string;
}

@Schema({ _id: false })
export class StatusEntry {
  @Prop({ type: String, enum: LEAD_STATUSES, required: true }) status: LeadStatus;
  @Prop({ type: Date, required: true }) at: Date;
  @Prop({ type: ActorRef, default: null }) by: ActorRef | null;
}

@Schema()
export class Note {
  _id: Types.ObjectId;
  @Prop({ type: String, required: true, maxlength: 2000 }) body: string;
  @Prop({ type: Date, required: true }) at: Date;
  @Prop({ type: ActorRef, required: true }) by: ActorRef;
}

@Schema({ _id: false })
export class LeadMeta {
  /** sha256(salt + ip): lets us spot repeat senders without storing the IP. */
  @Prop({ type: String, default: null }) ipHash: string | null;
  @Prop({ type: String, default: null, maxlength: 300 }) userAgent: string | null;
}

@Schema({ collection: 'leads', timestamps: true, versionKey: false })
export class Lead {
  @Prop({ type: String, required: true, unique: true }) reference: string;
  @Prop({ type: Brief, required: true }) brief: Brief;
  @Prop({ type: Contact, required: true }) contact: Contact;
  @Prop({ type: Source, default: () => ({}) }) source: Source;
  @Prop({ type: String, enum: LEAD_SCORES, required: true }) score: LeadScore;
  @Prop({ type: String, enum: LEAD_STATUSES, default: 'new' }) status: LeadStatus;
  @Prop({ type: [StatusEntry], default: [] }) statusHistory: StatusEntry[];
  @Prop({ type: [SchemaFactory.createForClass(Note)], default: [] }) notes: Note[];
  @Prop({ type: LeadMeta, default: () => ({}) }) meta: LeadMeta;
  @Prop({ type: Date, required: true }) consentAt: Date;
  @Prop({ type: Date, required: true }) deleteAfter: Date;
  @Prop({ type: Date, default: null }) readAt: Date | null;

  createdAt: Date;
  updatedAt: Date;
}

export type LeadDocument = HydratedDocument<Lead>;
export const LeadSchema = SchemaFactory.createForClass(Lead);

// Index design follows the admin queries (status tabs, score filter, email lookups).
LeadSchema.index({ status: 1, createdAt: -1 });
LeadSchema.index({ score: 1, createdAt: -1 });
LeadSchema.index({ 'contact.email': 1, createdAt: -1 });
LeadSchema.index({ createdAt: -1 });
// TTL: MongoDB removes a lead once deleteAfter has passed.
LeadSchema.index({ deleteAfter: 1 }, { expireAfterSeconds: 0 });
