import { CanActivate, ExecutionContext, Inject, Injectable, Logger } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';

import { AppException } from '@/common/exceptions/app.exception';
import { ErrorCode } from '@/common/exceptions/error-codes';
import type { AppRequest } from '@/common/interfaces/request.interface';
import { hmacSha256, safeEqual } from '@/common/utils/hash';
import { integrationsConfig } from '@/core/config/integrations.config';

export const CAL_SIGNATURE_HEADER = 'x-cal-signature-256';

/**
 * Verifies Cal.com's signature: hex HMAC-SHA256 of the *raw* request body.
 * The raw bytes come from NestFactory.create({ rawBody: true }); re-serialising the
 * parsed JSON would not match byte for byte.
 */
@Injectable()
export class CalSignatureGuard implements CanActivate {
  private readonly logger = new Logger(CalSignatureGuard.name);

  constructor(
    @Inject(integrationsConfig.KEY)
    private readonly config: ConfigType<typeof integrationsConfig>,
  ) {}

  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest<AppRequest & { headers: Record<string, unknown> }>();
    const secret = this.config.calWebhookSecret;
    if (!secret) {
      this.logger.error('CAL_WEBHOOK_SECRET is not set: rejecting webhook');
      throw this.invalid();
    }
    const given = req.headers[CAL_SIGNATURE_HEADER];
    if (typeof given !== 'string' || !req.rawBody) throw this.invalid();
    const expected = hmacSha256(secret, req.rawBody);
    if (!safeEqual(given.trim().toLowerCase(), expected)) throw this.invalid();
    return true;
  }

  private invalid() {
    return new AppException(ErrorCode.INVALID_SIGNATURE, 'Invalid webhook signature', 401);
  }
}
