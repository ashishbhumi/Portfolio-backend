import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';

import { AllExceptionsFilter } from '@/common/filters/all-exceptions.filter';
import { AppThrottlerGuard } from '@/common/guards/app-throttler.guard';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { AuditInterceptor } from '@/common/interceptors/audit.interceptor';
import { PublicCacheInterceptor } from '@/common/interceptors/cache.interceptor';
import { LoggingInterceptor } from '@/common/interceptors/logging.interceptor';
import { TimeoutInterceptor } from '@/common/interceptors/timeout.interceptor';
import { TransformResponseInterceptor } from '@/common/interceptors/transform-response.interceptor';
import { AppCacheModule } from '@/core/cache/cache.module';
import { AppConfigModule } from '@/core/config/config.module';
import { CountersModule } from '@/core/database/counters/counters.module';
import { DatabaseModule } from '@/core/database/database.module';
import { EventsModule } from '@/core/events/events.module';
import { HealthModule } from '@/core/health/health.module';
import { LoggerModule } from '@/core/logger/logger.module';
import { MailModule } from '@/core/mail/mail.module';
import { StorageModule } from '@/core/storage/storage.module';
import { AuditLogsModule } from '@/modules/audit-logs/audit-logs.module';
import { AuthModule } from '@/modules/auth/auth.module';
import { LeadsModule } from '@/modules/leads/leads.module';
import { NotificationsModule } from '@/modules/notifications/notifications.module';
import { SettingsModule } from '@/modules/settings/settings.module';
import { UploadsModule } from '@/modules/uploads/uploads.module';
import { TestimonialsModule } from '@/modules/testimonials/testimonials.module';
import { FaqsModule } from '@/modules/faqs/faqs.module';
import { TechnologiesModule } from '@/modules/technologies/technologies.module';
import { ShipLogsModule } from '@/modules/ship-logs/ship-logs.module';
import { ServicesModule } from '@/modules/services/services.module';
import { PlansModule } from '@/modules/plans/plans.module';
import { ProjectsModule } from '@/modules/projects/projects.module';
import { PostsModule } from '@/modules/posts/posts.module';
import { LabProjectsModule } from '@/modules/lab-projects/lab-projects.module';
import { BookingsModule } from '@/modules/bookings/bookings.module';
import { StatsModule } from '@/modules/stats/stats.module';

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
    StorageModule,
    AppCacheModule,
    HealthModule,
    // Default rate limit for every route: 100 requests / minute / IP. Routes tighten it with @Throttle.
    ThrottlerModule.forRoot({ throttlers: [{ name: 'default', ttl: 60_000, limit: 100 }] }),
    // features
    AuthModule,
    LeadsModule,
    NotificationsModule,
    SettingsModule,
    UploadsModule,
    TestimonialsModule,
    FaqsModule,
    TechnologiesModule,
    ShipLogsModule,
    ServicesModule,
    PlansModule,
    ProjectsModule,
    PostsModule,
    LabProjectsModule,
    BookingsModule,
    StatsModule,
    AuditLogsModule,
  ],
  providers: [
    // Guards run in this order: rate limit (cheap) → authentication → roles.
    { provide: APP_GUARD, useClass: AppThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    // Interceptors run in this order on the way in (Transform is outermost, so it wraps the final value).
    { provide: APP_INTERCEPTOR, useClass: TransformResponseInterceptor },
    { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },
    { provide: APP_INTERCEPTOR, useFactory: () => new TimeoutInterceptor() },
    // Innermost: they see the handler's raw value (audit reads created ids, cache stores data only).
    { provide: APP_INTERCEPTOR, useClass: AuditInterceptor },
    { provide: APP_INTERCEPTOR, useClass: PublicCacheInterceptor },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
})
export class AppModule {}
