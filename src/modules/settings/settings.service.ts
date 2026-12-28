import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';

import { toDottedSet } from '@/common/utils/with-id';

import type { UpdateSettingsDto } from './dto/update-settings.dto';
import { DEFAULT_SETTINGS, SETTINGS_ID, Settings } from './schemas/settings.schema';

export interface SettingsResponse {
  availability: Settings['availability'];
  contact: Settings['contact'];
  socials: Settings['socials'];
  priceBands: Settings['priceBands'];
  seo: Settings['seo'];
  updatedAt: Date | null;
}

/** Explicit field list: anything added to the schema later stays private until listed here. */
function toResponse(s: Settings): SettingsResponse {
  return {
    availability: {
      status: s.availability.status,
      nextSlot: s.availability.nextSlot ?? null,
      note: s.availability.note ?? null,
    },
    contact: {
      email: s.contact.email,
      whatsapp: s.contact.whatsapp ?? null,
      location: s.contact.location ?? null,
      timezone: s.contact.timezone,
    },
    socials: {
      github: s.socials.github ?? null,
      linkedin: s.socials.linkedin ?? null,
      x: s.socials.x ?? null,
      dribbble: s.socials.dribbble ?? null,
      youtube: s.socials.youtube ?? null,
    },
    priceBands: {
      INR: s.priceBands.INR.map(({ tier, label }) => ({ tier, label })),
      USD: s.priceBands.USD.map(({ tier, label }) => ({ tier, label })),
    },
    seo: { title: s.seo.title, description: s.seo.description, ogImage: s.seo.ogImage ?? null },
    updatedAt: s.updatedAt ?? null,
  };
}

@Injectable()
export class SettingsService {
  constructor(@InjectModel(Settings.name) private readonly model: Model<Settings>) {}

  /** Reads the singleton, creating it with defaults on first use (race-safe upsert). */
  async get(): Promise<SettingsResponse> {
    const doc = await this.model
      .findOneAndUpdate(
        { _id: SETTINGS_ID },
        { $setOnInsert: { _id: SETTINGS_ID, ...DEFAULT_SETTINGS } },
        { upsert: true, returnDocument: 'after' },
      )
      .lean<Settings>()
      .exec();
    return toResponse(doc);
  }

  async update(dto: UpdateSettingsDto): Promise<SettingsResponse> {
    await this.get(); // make sure the document exists before a partial $set
    const $set = toDottedSet(dto as Record<string, unknown>);
    if (Object.keys($set).length) {
      await this.model.updateOne({ _id: SETTINGS_ID }, { $set }, { runValidators: true }).exec();
    }
    return this.get();
  }
}
