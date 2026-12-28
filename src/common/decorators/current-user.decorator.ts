import { createParamDecorator, type ExecutionContext } from '@nestjs/common';

import type { AppRequest, AuthUser } from '@/common/interfaces/request.interface';

/** @CurrentUser() user: AuthUser — the admin set by JwtAuthGuard. */
export const CurrentUser = createParamDecorator(
  (field: keyof AuthUser | undefined, ctx: ExecutionContext) => {
    const user = ctx.switchToHttp().getRequest<AppRequest>().user;
    return field ? user?.[field] : user;
  },
);
