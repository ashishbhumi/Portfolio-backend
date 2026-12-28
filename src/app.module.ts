import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';

import { AllExceptionsFilter } from '@/common/filters/all-exceptions.filter';
import { AppThrottlerGuard } from '@/common/guards/app-throttler.guard';
import { LoggingInterceptor } from '@/common/interceptors/logging.interceptor';
import { TimeoutInterceptor } from '@/common/interceptors/timeout.interceptor';
import { TransformResponseInterceptor } from '@/common/interceptors/transform-response.interceptor';
import { AppConfigModule } from '@/core/config/config.module';
import { CountersModule } from '@/core/database/counters/counters.module';
import { DatabaseModule } from '@/core/database/database.module';
import { EventsModule } from '@/core/events/events.module';
import { HealthModule } from '@/core/health/health.module';
import { LoggerModule } from '@/core/logger/logger.module';
import { MailModule } from '@/core/mail/mail.module';
import { LeadsModule } from '@/modules/leads/leads.module';
import { NotificationsModule } from '@/modules/notifications/notifications.module';

/**
 * Root module.
 *   core/    → config, database, logger, events, health…
 *   common/  → guards, pipes, filters, interceptors (registered globally below)
 *   modules/ → leads, auth, projects…
 */
@Module({
  imports: [
    // core
    AppConfigModule,
    LoggerModule,
    DatabaseModule,
    CountersModule,
    EventsModule,
    MailModule,
    HealthModule,
    // Default rate limit for every route: 100 requests / minute / IP. Routes tighten it with @Throttle.
    ThrottlerModule.forRoot({ throttlers: [{ name: 'default', ttl: 60_000, limit: 100 }] }),
    // features
    LeadsModule,
    NotificationsModule,
  ],
  providers: [
    // Guards run in this order: rate limit first (cheap), then auth (Feature 4).
    { provide: APP_GUARD, useClass: AppThrottlerGuard },
    // Interceptors run in this order on the way in (Transform is outermost, so it wraps the final value).
    { provide: APP_INTERCEPTOR, useClass: TransformResponseInterceptor },
    { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },
    { provide: APP_INTERCEPTOR, useFactory: () => new TimeoutInterceptor() },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
})
export class AppModule {}
