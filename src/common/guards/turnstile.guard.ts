import {
  CanActivate,
  ExecutionContext,
  HttpStatus,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';

import { AppException } from '@/common/exceptions/app.exception';
import { ErrorCode } from '@/common/exceptions/error-codes';
import type { AppRequest } from '@/common/interfaces/request.interface';
import { appConfig, integrationsConfig } from '@/core/config';

const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

interface TurnstileBody {
  turnstileToken?: unknown;
  website_url?: unknown;
}

/**
 * Cloudflare Turnstile bot check for public forms.
 * - test: always passes
 * - dev without TURNSTILE_SECRET: passes with a warning
 * - production: secret required, fails closed if Cloudflare can't be reached
 * Honeypot submissions pass here so the controller can return a fake success.
 */
@Injectable()
export class TurnstileGuard implements CanActivate {
  private readonly logger = new Logger(TurnstileGuard.name);
  private warned = false;

  constructor(
    @Inject(appConfig.KEY) private readonly app: ConfigType<typeof appConfig>,
    @Inject(integrationsConfig.KEY)
    private readonly integrations: ConfigType<typeof integrationsConfig>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AppRequest>();
    const body = (req.body ?? {}) as TurnstileBody;

    if (typeof body.website_url === 'string' && body.website_url.trim() !== '') return true;
    if (this.app.isTest) return true;

    const secret = this.integrations.turnstileSecret;
    if (!secret) {
      if (this.app.isProd) throw this.fail('Bot check is not configured');
      if (!this.warned) {
        this.logger.warn('TURNSTILE_SECRET is empty: skipping the bot check (development only)');
        this.warned = true;
      }
      return true;
    }

    const token = typeof body.turnstileToken === 'string' ? body.turnstileToken : '';
    if (!token) throw this.fail('Please complete the bot check and try again');

    try {
      const form = new URLSearchParams({ secret, response: token });
      if (req.ip) form.set('remoteip', req.ip);
      const res = await fetch(VERIFY_URL, {
        method: 'POST',
        body: form,
        signal: AbortSignal.timeout(5000),
      });
      const result = (await res.json()) as { success?: boolean; 'error-codes'?: string[] };
      if (result.success) return true;
      this.logger.warn(`Turnstile rejected: ${(result['error-codes'] ?? []).join(',')}`);
    } catch (err) {
      this.logger.error(`Turnstile verify failed: ${(err as Error).message}`);
    }
    throw this.fail('Bot check failed, please refresh and try again');
  }

  private fail(message: string): AppException {
    return new AppException(ErrorCode.TURNSTILE_FAILED, message, HttpStatus.FORBIDDEN);
  }
}
