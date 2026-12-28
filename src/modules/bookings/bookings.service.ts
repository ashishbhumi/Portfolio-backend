import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Types, type Model } from 'mongoose';

import { ModelRepository } from '@/common/content/model.repository';
import type { WithId } from '@/common/content/crud.service';
import type { Lean } from '@/common/repositories/base.repository';
import { REFERENCE_PATTERN } from '@/common/utils/reference-id';
import { withId } from '@/common/utils/with-id';
import { LeadBookingsReader, LeadsAdminService } from '@/modules/leads/leads-admin.service';
import { LeadsRepository } from '@/modules/leads/repositories/leads.repository';

import type { CalBookingPayload, CalWebhookBody } from './dto/cal-webhook.dto';
import type { QueryBookingsDto } from './dto/query-bookings.dto';
import { Booking } from './schemas/booking.schema';

export type BookingResponse = WithId<Booking>;

/** Lead statuses a booked call moves forward; later stages are left alone. */
const ADVANCE_FROM = ['new', 'contacted'] as const;

@Injectable()
export class BookingsService extends LeadBookingsReader implements OnModuleInit {
  private readonly logger = new Logger(BookingsService.name);
  private readonly repo: ModelRepository<Booking>;

  constructor(
    @InjectModel(Booking.name) model: Model<Booking>,
    private readonly leads: LeadsRepository,
    private readonly leadsAdmin: LeadsAdminService,
  ) {
    super();
    this.repo = new ModelRepository(model, ['startTime', 'createdAt'], { startTime: -1 });
  }

  /** Lets lead detail include bookings without LeadsModule importing this module. */
  onModuleInit(): void {
    this.leadsAdmin.registerBookingsReader(this);
  }

  toResponse(doc: Lean<Booking>): BookingResponse {
    return withId(doc);
  }

  async forLead(leadId: string): Promise<BookingResponse[]> {
    const docs = await this.repo.find(
      { leadId: new Types.ObjectId(leadId) },
      { sort: { startTime: 1 } },
    );
    return docs.map((d) => this.toResponse(d));
  }

  async list(q: QueryBookingsDto) {
    const filter: Record<string, unknown> = {};
    if (q.leadId) filter.leadId = new Types.ObjectId(q.leadId);
    if (q.upcoming) {
      filter.startTime = { $gte: new Date() };
      filter.status = 'scheduled'; // not cancelled, and not replaced by a reschedule
    }
    const page = await this.repo.findPaginated(filter, {
      ...q,
      sort: q.upcoming ? 'startTime' : (q.sort ?? '-startTime'),
    });
    return page.map((d) => this.toResponse(d));
  }

  async upcoming(limit: number): Promise<BookingResponse[]> {
    const docs = await this.repo.find(
      { startTime: { $gte: new Date() }, status: 'scheduled' },
      { sort: { startTime: 1 }, limit },
    );
    return docs.map((d) => this.toResponse(d));
  }

  /** Calls that are still on: scheduled, starting after `since`. */
  countScheduledSince(since: Date): Promise<number> {
    return this.repo.count({ status: 'scheduled', startTime: { $gte: since } });
  }

  /** Idempotent: upsert by Cal.com uid. Returns the booking id, or null for ignored events. */
  async handleWebhook(body: CalWebhookBody): Promise<string | null> {
    const event = body.triggerEvent;
    const p = body.payload;
    if (!p?.uid || !event) return null;

    if (event === 'BOOKING_CANCELLED') {
      const doc = await this.repo.raw
        .findOneAndUpdate(
          { calBookingId: p.uid },
          { $set: { status: 'cancelled' } },
          { returnDocument: 'after' },
        )
        .lean<Lean<Booking>>()
        .exec();
      if (!doc) {
        // Cancelled before we ever saw it: store it so the history is complete.
        return this.upsert(p, 'cancelled');
      }
      return doc._id.toString();
    }

    if (event === 'BOOKING_RESCHEDULED') {
      const previous = p.rescheduleUid ?? p.fromReschedule;
      if (previous && previous !== p.uid) {
        await this.repo.raw
          .updateOne({ calBookingId: previous }, { $set: { status: 'rescheduled' } })
          .exec();
      }
      return this.upsert(p, 'scheduled');
    }

    if (event === 'BOOKING_CREATED') return this.upsert(p, 'scheduled');

    this.logger.debug(`Ignoring Cal.com event ${event}`);
    return null;
  }

  private async upsert(p: CalBookingPayload, status: Booking['status']): Promise<string | null> {
    if (!p.startTime || !p.endTime) return null;
    const attendee = p.attendees?.[0] ?? {};
    const email = (attendee.email ?? '').toLowerCase();
    const lead = await this.matchLead(p, email);

    const doc = await this.repo.raw
      .findOneAndUpdate(
        { calBookingId: p.uid },
        {
          $set: {
            title: (p.title ?? 'Discovery call').slice(0, 200),
            attendeeName: (attendee.name ?? '').slice(0, 120),
            attendeeEmail: email,
            startTime: new Date(p.startTime),
            endTime: new Date(p.endTime),
            status,
            meetingUrl: p.videoCallData?.url ?? p.metadata?.videoCallUrl ?? urlOrNull(p.location),
            leadId: lead?._id ?? null,
            leadReference: lead?.reference ?? null,
          },
        },
        { upsert: true, returnDocument: 'after' },
      )
      .lean<Lean<Booking>>()
      .exec();

    if (lead && status === 'scheduled') {
      await this.leads.advanceStatus(lead._id.toString(), ADVANCE_FROM, 'call_booked');
    }
    return doc._id.toString();
  }

  /** 1) a BRF reference anywhere in the notes/answers, 2) the newest lead with that email. */
  private async matchLead(p: CalBookingPayload, email: string) {
    const text = [
      p.description,
      p.additionalNotes,
      JSON.stringify(p.responses ?? {}),
      JSON.stringify(p.metadata ?? {}),
    ]
      .filter(Boolean)
      .join(' ');
    const ref = REFERENCE_PATTERN.exec(text)?.[0];
    if (ref) {
      const byRef = await this.leads.findOne({ reference: ref });
      if (byRef) return byRef;
    }
    return email ? this.leads.newestByEmail(email) : null;
  }
}

function urlOrNull(value: string | null | undefined): string | null {
  return value && /^https?:\/\//.test(value) ? value : null;
}
