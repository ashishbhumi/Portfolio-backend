/**
 * The parts of a Cal.com webhook we read. Cal.com sends many more fields; the body is
 * validated by its signature, not by a DTO, so unknown fields never cause a 400.
 * https://cal.com/docs/developing/guides/automation/webhooks
 */
export interface CalAttendee {
  name?: string;
  email?: string;
  timeZone?: string;
}

export interface CalBookingPayload {
  uid?: string;
  bookingId?: number;
  title?: string;
  startTime?: string;
  endTime?: string;
  description?: string | null;
  additionalNotes?: string | null;
  attendees?: CalAttendee[];
  responses?: Record<string, unknown>;
  metadata?: { videoCallUrl?: string } & Record<string, unknown>;
  videoCallData?: { url?: string };
  location?: string | null;
  /** On a reschedule, the uid of the booking it replaces. */
  rescheduleUid?: string;
  fromReschedule?: string;
}

export interface CalWebhookBody {
  triggerEvent?: string;
  createdAt?: string;
  payload?: CalBookingPayload;
}

export const CAL_EVENTS = ['BOOKING_CREATED', 'BOOKING_RESCHEDULED', 'BOOKING_CANCELLED'] as const;
