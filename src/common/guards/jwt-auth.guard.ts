import { CanActivate, ExecutionContext, Inject, Injectable } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { JwtService, TokenExpiredError } from '@nestjs/jwt';

import { IS_PUBLIC_KEY } from '@/common/decorators/public.decorator';
import { AppException } from '@/common/exceptions/app.exception';
import { ErrorCode } from '@/common/exceptions/error-codes';
import type { AppRequest } from '@/common/interfaces/request.interface';
import { authConfig } from '@/core/config';
import { AdminsRepository } from '@/modules/admins/admins.repository';
import type { JwtPayload } from '@/modules/auth/strategies/jwt-payload';

/**
 * Global guard: every route needs a valid access token unless marked @Public().
 * The admin is re-read on each request, so deleting an admin or changing a role
 * takes effect immediately instead of after the token expires.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly admins: AdminsRepository,
    @Inject(authConfig.KEY) private readonly auth: ConfigType<typeof authConfig>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (context.getType() !== 'http') return true;
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const req = context.switchToHttp().getRequest<AppRequest>();
    const [scheme, token] = (req.header('authorization') ?? '').split(' ');
    if (scheme !== 'Bearer' || !token) throw AppException.unauthorized('Please log in');

    let payload: JwtPayload;
    try {
      payload = await this.jwt.verifyAsync<JwtPayload>(token, { secret: this.auth.accessSecret });
    } catch (err) {
      if (err instanceof TokenExpiredError) {
        throw AppException.unauthorized('Session expired', ErrorCode.TOKEN_EXPIRED);
      }
      throw AppException.unauthorized('Invalid session');
    }
    if (payload.typ !== 'access') throw AppException.unauthorized('Invalid session');

    const admin = await this.admins.findById(payload.sub);
    if (!admin) throw AppException.unauthorized('Invalid session');

    req.user = { id: admin._id.toString(), email: admin.email, name: admin.name, role: admin.role };
    return true;
  }
}
