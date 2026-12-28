import type { Request } from 'express';

import type { Role } from '@/common/constants/enums';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: Role;
}

export interface AppRequest extends Request {
  id: string;
  user?: AuthUser;
  rawBody?: Buffer;
}
