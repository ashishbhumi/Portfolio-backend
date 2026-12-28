import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

export const AUDIT_ACTIONS = ['create', 'update', 'delete'] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];
/** Audit entries are kept for a year. */
export const AUDIT_RETENTION_SECONDS = 365 * 24 * 60 * 60;

@Schema({ _id: false })
export class AuditActor {
  @Prop({ type: Types.ObjectId, required: true }) id: Types.ObjectId;
  @Prop({ type: String, required: true }) name: string;
}

/** Who changed what, when. Never the request body (it may hold personal data). */
@Schema({ collection: 'audit_logs', versionKey: false })
export class AuditLog {
  @Prop({ type: SchemaFactory.createForClass(AuditActor), default: null }) admin: AuditActor | null;
  @Prop({ type: String, enum: AUDIT_ACTIONS, required: true }) action: AuditAction;
  @Prop({ type: String, required: true }) method: string;
  @Prop({ type: String, required: true, maxlength: 300 }) path: string;
  @Prop({ type: String, required: true, index: true }) entity: string;
  @Prop({ type: String, default: null }) entityId: string | null;
  @Prop({ type: String, required: true }) requestId: string;
  @Prop({ type: Date, default: () => new Date() }) at: Date;
}

export const AuditLogSchema = SchemaFactory.createForClass(AuditLog);
AuditLogSchema.index({ at: -1 });
AuditLogSchema.index({ at: 1 }, { expireAfterSeconds: AUDIT_RETENTION_SECONDS, name: 'at_ttl' });
