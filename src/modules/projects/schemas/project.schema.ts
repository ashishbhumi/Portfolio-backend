import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

import {
  PUBLISH_STATUSES,
  WORK_TYPES,
  type PublishStatus,
  type WorkType,
} from '@/common/constants/enums';

@Schema({ _id: false })
export class Metric {
  @Prop({ type: String, required: true, maxlength: 20 }) value: string;
  @Prop({ type: String, required: true, maxlength: 60 }) label: string;
}

@Schema({ _id: false })
export class CaseSections {
  @Prop({ type: String, default: '' }) problem: string;
  @Prop({ type: String, default: '' }) approach: string;
  @Prop({ type: String, default: '' }) build: string;
  @Prop({ type: String, default: '' }) results: string;
}

@Schema({ _id: false })
export class ProjectSeo {
  @Prop({ type: String, default: null, maxlength: 70 }) title: string | null;
  @Prop({ type: String, default: null, maxlength: 200 }) description: string | null;
}

@Schema({ collection: 'projects', timestamps: true, versionKey: false })
export class Project {
  @Prop({ type: String, required: true, unique: true, lowercase: true, trim: true }) slug: string;
  @Prop({ type: String, required: true, trim: true, maxlength: 120 }) title: string;
  @Prop({ type: String, default: '', trim: true, maxlength: 80 }) client: string;
  @Prop({ type: String, enum: WORK_TYPES, required: true }) type: WorkType;
  @Prop({ type: Number, required: true, min: 2000, max: 2100 }) year: number;
  @Prop({ type: String, required: true, maxlength: 300 }) summary: string;
  @Prop({ type: String, default: null, maxlength: 80 }) role: string | null;
  @Prop({ type: String, default: null, maxlength: 40 }) duration: string | null;
  @Prop({ type: String, default: null }) liveUrl: string | null;
  @Prop({ type: String, default: null }) cover: string | null;
  @Prop({ type: String, default: null, maxlength: 200 }) coverAlt: string | null;
  @Prop({ type: String, default: null }) accent: string | null;
  @Prop({ type: [SchemaFactory.createForClass(Metric)], default: [] }) metrics: Metric[];
  @Prop({ type: [String], default: [] }) stack: string[];
  @Prop({ type: SchemaFactory.createForClass(CaseSections), default: () => ({}) })
  sections: CaseSections;
  @Prop({ type: Types.ObjectId, default: null }) testimonialId: Types.ObjectId | null;
  @Prop({ type: Boolean, default: false }) featured: boolean;
  @Prop({ type: Number, default: 0 }) order: number;
  @Prop({ type: String, enum: PUBLISH_STATUSES, default: 'draft' }) status: PublishStatus;
  @Prop({ type: Date, default: null }) publishedAt: Date | null;
  @Prop({ type: SchemaFactory.createForClass(ProjectSeo), default: () => ({}) }) seo: ProjectSeo;

  createdAt?: Date;
  updatedAt?: Date;
}

export const ProjectSchema = SchemaFactory.createForClass(Project);
ProjectSchema.index({ status: 1, order: 1 });
ProjectSchema.index({ status: 1, type: 1, order: 1 });
