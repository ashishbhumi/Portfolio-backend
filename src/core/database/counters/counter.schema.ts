import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

/** One document per sequence, e.g. { _id: 'lead-2026', seq: 142 }. */
@Schema({ collection: 'counters', versionKey: false })
export class Counter {
  @Prop({ type: String, required: true })
  _id: string;

  @Prop({ type: Number, required: true, default: 0 })
  seq: number;
}

export const CounterSchema = SchemaFactory.createForClass(Counter);
