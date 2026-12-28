import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

import { BOOKING_STATUSES, type BookingStatus } from '@/common/constants/enums';

@Schema({ collection: 'bookings', timestamps: true, versionKey: false })
export class Booking {
  /** Cal.com booking uid: the idempotency key. */
  @Prop({ type: String, required: true, unique: true }) calBookingId: string;
  @Prop({ type: Types.ObjectId, default: null, index: true }) leadId: Types.ObjectId | null;
  @Prop({ type: String, default: null }) leadReference: string | null;
  @Prop({ type: String, default: 'Discovery call', maxlength: 200 }) title: string;
  @Prop({ type: String, default: '', maxlength: 120 }) attendeeName: string;
  @Prop({ type: String, default: '', lowercase: true, trim: true }) attendeeEmail: string;
  @Prop({ type: Date, required: true }) startTime: Date;
  @Prop({ type: Date, required: true }) endTime: Date;
  @Prop({ type: String, enum: BOOKING_STATUSES, default: 'scheduled' }) status: BookingStatus;
  @Prop({ type: String, default: null }) meetingUrl: string | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const BookingSchema = SchemaFactory.createForClass(Booking);
BookingSchema.index({ status: 1, startTime: 1 });
