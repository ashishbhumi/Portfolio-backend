import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

@Schema({ collection: 'testimonials', timestamps: true, versionKey: false })
export class Testimonial {
  @Prop({ type: String, required: true, trim: true, maxlength: 1000 }) quote: string;
  @Prop({ type: String, required: true, trim: true, maxlength: 80 }) name: string;
  @Prop({ type: String, default: null, maxlength: 80 }) role: string | null;
  @Prop({ type: String, default: null, maxlength: 80 }) company: string | null;
  @Prop({ type: String, default: null }) avatar: string | null;
  @Prop({ type: Types.ObjectId, default: null }) projectId: Types.ObjectId | null;
  @Prop({ type: Number, min: 1, max: 5, default: 5 }) rating: number;
  @Prop({ type: Boolean, default: false }) featured: boolean;
  @Prop({ type: Boolean, default: true }) published: boolean;
  @Prop({ type: Number, default: 0 }) order: number;
}

export const TestimonialSchema = SchemaFactory.createForClass(Testimonial);
TestimonialSchema.index({ published: 1, order: 1 });
