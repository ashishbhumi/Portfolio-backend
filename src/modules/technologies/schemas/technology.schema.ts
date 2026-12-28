import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

import { TECH_CATEGORIES, type TechCategory } from '@/common/constants/enums';

@Schema({ collection: 'technologies', timestamps: true, versionKey: false })
export class Technology {
  @Prop({ type: String, required: true, trim: true, maxlength: 60, unique: true }) name: string;
  @Prop({ type: String, enum: TECH_CATEGORIES, required: true }) category: TechCategory;
  @Prop({ type: Boolean, default: false }) featured: boolean;
  @Prop({ type: Number, default: 0 }) order: number;
}

export const TechnologySchema = SchemaFactory.createForClass(Technology);
TechnologySchema.index({ category: 1, order: 1 });
