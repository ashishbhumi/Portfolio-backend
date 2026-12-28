import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

import { FAQ_PAGES, type FaqPage } from '@/common/constants/enums';

@Schema({ collection: 'faqs', timestamps: true, versionKey: false })
export class Faq {
  @Prop({ type: String, required: true, trim: true, maxlength: 200 }) question: string;
  @Prop({ type: String, required: true, maxlength: 3000 }) answer: string;
  @Prop({ type: String, enum: FAQ_PAGES, required: true }) page: FaqPage;
  @Prop({ type: Number, default: 0 }) order: number;
  @Prop({ type: Boolean, default: true }) published: boolean;
}

export const FaqSchema = SchemaFactory.createForClass(Faq);
FaqSchema.index({ page: 1, published: 1, order: 1 });
