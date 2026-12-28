import { Module } from '@nestjs/common';
import { EventEmitterModule } from '@nestjs/event-emitter';

/**
 * Modules talk through events instead of importing each other,
 * e.g. leads emits `lead.created` and notifications listens.
 */
@Module({
  imports: [EventEmitterModule.forRoot({ wildcard: true, delimiter: '.' })],
})
export class EventsModule {}
