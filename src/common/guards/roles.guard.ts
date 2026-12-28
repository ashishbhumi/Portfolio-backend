import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import type { Role } from '@/common/constants/enums';
import { ROLES_KEY } from '@/common/decorators/roles.decorator';
import { AppException } from '@/common/exceptions/app.exception';
import type { AppRequest } from '@/common/interfaces/request.interface';

/** Global guard (after JwtAuthGuard). Routes without @Roles allow any admin. */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!roles?.length) return true;
    const user = context.switchToHttp().getRequest<AppRequest>().user;
    if (!user || !roles.includes(user.role)) throw AppException.forbidden();
    return true;
  }
}
