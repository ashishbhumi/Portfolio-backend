import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

import { SHIP_LOG_TAGS, type ShipLogTag } from '@/common/constants/enums';

@Schema({ collection: 'ship_logs', timestamps: true, versionKey: false })
export class ShipLog {
  @Prop({ type: Date, required: true }) date: Date;
  @Prop({ type: String, required: true, trim: true, maxlength: 140 }) title: string;
  @Prop({ type: String, default: null, maxlength: 30 }) version: string | null;
  @Prop({ type: String, default: null, maxlength: 500 }) note: string | null;
  @Prop({ type: String, enum: SHIP_LOG_TAGS, default: 'project' }) tag: ShipLogTag;
  @Prop({ type: String, default: null }) link: string | null;
  @Prop({ type: Boolean, default: true }) published: boolean;
}

export const ShipLogSchema = SchemaFactory.createForClass(ShipLog);
ShipLogSchema.index({ published: 1, date: -1 });
