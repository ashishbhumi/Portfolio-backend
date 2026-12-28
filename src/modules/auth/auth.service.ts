import { Inject, Injectable, Logger } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { generateSecret, generateURI, verifySync } from 'otplib';
import QRCode from 'qrcode';
import { ulid } from 'ulid';

import { AppException } from '@/common/exceptions/app.exception';
import { ErrorCode } from '@/common/exceptions/error-codes';
import type { Lean } from '@/common/repositories/base.repository';
import { durationToSeconds } from '@/common/utils/duration';
import { sha256 } from '@/common/utils/hash';
import { authConfig } from '@/core/config';
import { AdminsRepository } from '@/modules/admins/admins.repository';
import type { Admin } from '@/modules/admins/schemas/admin.schema';

import type { JwtPayload } from './strategies/jwt-payload';

export interface IssuedSession {
  accessToken: string;
  expiresIn: number;
  refreshToken: string;
  refreshMaxAgeMs: number;
  admin: Lean<Admin>;
}

export type LoginResult =
  { kind: 'session'; session: IssuedSession } | { kind: '2fa'; tempToken: string };

const TOTP_ISSUER = 'yourname.dev';
const TEMP_TOKEN_TTL = '5m';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  /** Verified against when the email doesn't exist, so timing doesn't reveal which emails are real. */
  private dummyHash?: Promise<string>;

  constructor(
    private readonly admins: AdminsRepository,
    private readonly jwt: JwtService,
    @Inject(authConfig.KEY) private readonly config: ConfigType<typeof authConfig>,
  ) {}

  static hashPassword(password: string): Promise<string> {
    return argon2.hash(password, { type: argon2.argon2id });
  }

  async login(email: string, password: string, userAgent?: string): Promise<LoginResult> {
    const admin = await this.admins.findByEmailWithSecrets(email);
    this.dummyHash ??= AuthService.hashPassword('not-a-real-password');
    const ok = await argon2
      .verify(admin?.passwordHash ?? (await this.dummyHash), password)
      .catch(() => false);
    if (!admin || !ok)
      throw AppException.unauthorized('Wrong email or password', ErrorCode.INVALID_CREDENTIALS);

    if (admin.twoFactorEnabled) {
      const tempToken = await this.jwt.signAsync(
        { sub: admin._id.toString(), typ: '2fa' } satisfies JwtPayload,
        { secret: this.config.accessSecret, expiresIn: TEMP_TOKEN_TTL },
      );
      return { kind: '2fa', tempToken };
    }
    return { kind: 'session', session: await this.issueSession(admin, userAgent) };
  }

  async verifyTwoFactor(
    tempToken: string,
    code: string,
    userAgent?: string,
  ): Promise<IssuedSession> {
    const payload = await this.verifyToken(
      tempToken,
      this.config.accessSecret,
      '2fa',
      'Login step expired, please sign in again',
    );
    const admin = await this.admins.findByIdWithSecrets(payload.sub);
    if (!admin?.twoFactorEnabled || !admin.twoFactorSecret)
      throw AppException.unauthorized('Invalid session');
    this.assertTotp(admin.twoFactorSecret, code);
    return this.issueSession(admin, userAgent);
  }

  /** Rotation: the presented refresh token is consumed and a new one issued. */
  async refresh(refreshToken: string | undefined, userAgent?: string): Promise<IssuedSession> {
    if (!refreshToken) throw AppException.unauthorized('Please log in');
    const payload = await this.verifyToken(
      refreshToken,
      this.config.refreshSecret,
      'refresh',
      'Please log in',
    );

    const consumed = await this.admins.consumeSession(payload.sub, sha256(refreshToken));
    if (!consumed) {
      // A valid signature for a session that no longer exists means the token was reused:
      // treat as stolen and sign out every device.
      this.logger.warn(
        `Refresh token reuse detected for admin ${payload.sub}: revoking all sessions`,
      );
      await this.admins.revokeAllSessions(payload.sub);
      throw AppException.unauthorized('Session ended, please log in again');
    }
    const admin = await this.admins.findById(payload.sub);
    if (!admin) throw AppException.unauthorized('Please log in');
    return this.issueSession(admin, userAgent);
  }

  async logout(refreshToken: string | undefined): Promise<void> {
    if (!refreshToken) return;
    try {
      const payload = await this.jwt.verifyAsync<JwtPayload>(refreshToken, {
        secret: this.config.refreshSecret,
      });
      await this.admins.consumeSession(payload.sub, sha256(refreshToken));
    } catch {
      // Expired or invalid: nothing to revoke.
    }
  }

  async me(adminId: string): Promise<Lean<Admin>> {
    const admin = await this.admins.findById(adminId);
    if (!admin) throw AppException.unauthorized('Please log in');
    return admin;
  }

  async setupTwoFactor(adminId: string) {
    const admin = await this.me(adminId);
    const secret = generateSecret();
    const otpauthUrl = generateURI({ issuer: TOTP_ISSUER, label: admin.email, secret });
    await this.admins.updateById(adminId, { twoFactorPendingSecret: secret });
    return {
      qrDataUrl: await QRCode.toDataURL(otpauthUrl, { margin: 1, width: 240 }),
      secret,
      otpauthUrl,
    };
  }

  async enableTwoFactor(adminId: string, code: string): Promise<Lean<Admin>> {
    const admin = await this.admins.findByIdWithSecrets(adminId);
    if (!admin?.twoFactorPendingSecret) {
      throw AppException.validation('Start 2FA setup first', { code: 'Start 2FA setup first' });
    }
    this.assertTotp(admin.twoFactorPendingSecret, code);
    return (await this.admins.updateById(adminId, {
      twoFactorEnabled: true,
      twoFactorSecret: admin.twoFactorPendingSecret,
      twoFactorPendingSecret: null,
    }))!;
  }

  async disableTwoFactor(adminId: string, code: string): Promise<Lean<Admin>> {
    const admin = await this.admins.findByIdWithSecrets(adminId);
    if (!admin?.twoFactorEnabled || !admin.twoFactorSecret) return this.me(adminId);
    this.assertTotp(admin.twoFactorSecret, code);
    return (await this.admins.updateById(adminId, {
      twoFactorEnabled: false,
      twoFactorSecret: null,
      twoFactorPendingSecret: null,
    }))!;
  }

  private assertTotp(secret: string, code: string): void {
    // ±30s tolerance for clock drift between phone and server.
    const result = verifySync({ secret, token: code, epochTolerance: 30 });
    if (!result.valid)
      throw AppException.unauthorized(
        'That code didn’t work, try the latest one',
        ErrorCode.INVALID_2FA_CODE,
      );
  }

  private async verifyToken(
    token: string,
    secret: string,
    typ: JwtPayload['typ'],
    message: string,
  ) {
    try {
      const payload = await this.jwt.verifyAsync<JwtPayload>(token, { secret });
      if (payload.typ !== typ) throw new Error('wrong token type');
      return payload;
    } catch {
      throw AppException.unauthorized(message);
    }
  }

  private async issueSession(admin: Lean<Admin>, userAgent?: string): Promise<IssuedSession> {
    const sub = admin._id.toString();
    const accessTtl = durationToSeconds(this.config.accessTtl);
    const refreshTtl = durationToSeconds(this.config.refreshTtl);
    const jti = ulid();

    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync({ sub, typ: 'access', role: admin.role } satisfies JwtPayload, {
        secret: this.config.accessSecret,
        expiresIn: accessTtl,
      }),
      this.jwt.signAsync({ sub, typ: 'refresh', jti } satisfies JwtPayload, {
        secret: this.config.refreshSecret,
        expiresIn: refreshTtl,
      }),
    ]);

    await this.admins.addSession(sub, {
      hash: sha256(refreshToken),
      jti,
      expiresAt: new Date(Date.now() + refreshTtl * 1000),
      createdAt: new Date(),
      userAgent: userAgent?.slice(0, 200) ?? null,
    });

    return {
      accessToken,
      expiresIn: accessTtl,
      refreshToken,
      refreshMaxAgeMs: refreshTtl * 1000,
      admin,
    };
  }
}
