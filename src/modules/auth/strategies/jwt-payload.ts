import type { Role } from '@/common/constants/enums';

export type TokenType = 'access' | 'refresh' | '2fa';

export interface JwtPayload {
  sub: string;
  typ: TokenType;
  role?: Role;
  jti?: string;
}
