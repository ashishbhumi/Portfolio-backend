import { SetMetadata } from '@nestjs/common';

import type { Role } from '@/common/constants/enums';

export const ROLES_KEY = 'auth:roles';

/** @Roles('owner') — only these roles may call the route. */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
