import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { HydratedDocument } from 'mongoose';

import { ROLES, type Role } from '@/common/constants/enums';

/** Max concurrent sessions (devices) per admin. The oldest is dropped beyond this. */
export const MAX_SESSIONS = 5;

@Schema({ _id: false })
export class RefreshSession {
  /** sha256 of the refresh JWT, never the token itself. */
  @Prop({ type: String, required: true }) hash: string;
  @Prop({ type: String, required: true }) jti: string;
  @Prop({ type: Date, required: true }) expiresAt: Date;
  @Prop({ type: Date, required: true }) createdAt: Date;
  @Prop({ type: String, default: null }) userAgent: string | null;
}

@Schema({ collection: 'admins', timestamps: true, versionKey: false })
export class Admin {
  @Prop({ type: String, required: true, trim: true, maxlength: 100 }) name: string;
  @Prop({ type: String, required: true, unique: true, lowercase: true, trim: true }) email: string;
  // Secrets are never selected by default: they must be asked for explicitly (+field).
  @Prop({ type: String, required: true, select: false }) passwordHash: string;
  @Prop({ type: String, enum: ROLES, default: 'editor' }) role: Role;
  @Prop({ type: Boolean, default: false }) twoFactorEnabled: boolean;
  @Prop({ type: String, default: null, select: false }) twoFactorSecret: string | null;
  @Prop({ type: String, default: null, select: false }) twoFactorPendingSecret: string | null;
  @Prop({ type: [RefreshSession], default: [], select: false }) sessions: RefreshSession[];
  @Prop({ type: Date, default: null }) lastLoginAt: Date | null;

  createdAt: Date;
  updatedAt: Date;
}

export type AdminDocument = HydratedDocument<Admin>;
export const AdminSchema = SchemaFactory.createForClass(Admin);
