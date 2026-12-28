import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

import { PUBLISH_STATUSES, type PublishStatus } from '@/common/constants/enums';

@Schema({ collection: 'posts', timestamps: true, versionKey: false })
export class Post {
  @Prop({ type: String, required: true, unique: true, lowercase: true, trim: true }) slug: string;
  @Prop({ type: String, required: true, trim: true, maxlength: 140 }) title: string;
  @Prop({ type: String, default: '', maxlength: 300 }) dek: string;
  /** Markdown. */
  @Prop({ type: String, default: '' }) body: string;
  @Prop({ type: [String], default: [] }) tags: string[];
  /** Computed on save: words / 200, at least 1. */
  @Prop({ type: Number, default: 1 }) readMinutes: number;
  @Prop({ type: String, default: null }) cover: string | null;
  @Prop({ type: String, enum: PUBLISH_STATUSES, default: 'draft' }) status: PublishStatus;
  @Prop({ type: Date, default: null }) publishedAt: Date | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const PostSchema = SchemaFactory.createForClass(Post);
PostSchema.index({ status: 1, publishedAt: -1 });
PostSchema.index({ status: 1, tags: 1, publishedAt: -1 });
