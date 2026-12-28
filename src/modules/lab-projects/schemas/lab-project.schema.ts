import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

import { LAB_STATUSES, type LabStatus } from '@/common/constants/enums';

@Schema({ collection: 'lab_projects', timestamps: true, versionKey: false })
export class LabProject {
  @Prop({ type: String, required: true, unique: true, lowercase: true, trim: true }) slug: string;
  @Prop({ type: String, required: true, trim: true, maxlength: 80 }) name: string;
  @Prop({ type: String, required: true, maxlength: 600 }) description: string;
  @Prop({ type: String, default: null }) repoUrl: string | null;
  @Prop({ type: String, default: null }) liveUrl: string | null;
  @Prop({ type: Number, default: 0, min: 0 }) stars: number;
  @Prop({ type: [String], default: [] }) tags: string[];
  @Prop({ type: String, enum: LAB_STATUSES, default: 'wip' }) status: LabStatus;
  @Prop({ type: Number, default: null }) year: number | null;
  @Prop({ type: Number, default: 0 }) order: number;
  @Prop({ type: Boolean, default: true }) published: boolean;
}

export const LabProjectSchema = SchemaFactory.createForClass(LabProject);
LabProjectSchema.index({ published: 1, order: 1 });
