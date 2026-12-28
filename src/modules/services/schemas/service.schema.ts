import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ collection: 'services', timestamps: true, versionKey: false })
export class Service {
  @Prop({ type: String, required: true, unique: true, lowercase: true, trim: true }) slug: string;
  @Prop({ type: String, required: true, trim: true, maxlength: 80 }) title: string;
  @Prop({ type: String, default: '', maxlength: 160 }) tagline: string;
  @Prop({ type: String, required: true, maxlength: 600 }) summary: string;
  @Prop({ type: [String], default: [] }) includes: string[];
  @Prop({ type: [String], default: [] }) deliverables: string[];
  @Prop({ type: [String], default: [] }) typicalProjects: string[];
  @Prop({ type: String, default: '', maxlength: 40 }) timeline: string;
  /** Integer paise. */
  @Prop({ type: Number, required: true, min: 0 }) fromPriceInr: number;
  /** Whole dollars. */
  @Prop({ type: Number, required: true, min: 0 }) fromPriceUsd: number;
  @Prop({ type: Number, default: 0 }) order: number;
  @Prop({ type: Boolean, default: true }) published: boolean;
}

export const ServiceSchema = SchemaFactory.createForClass(Service);
ServiceSchema.index({ published: 1, order: 1 });
