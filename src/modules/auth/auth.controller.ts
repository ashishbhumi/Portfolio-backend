import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { CookieOptions, Response } from 'express';

import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { Public } from '@/common/decorators/public.decorator';
import { ResponseMessage } from '@/common/decorators/response-message.decorator';
import { serialize } from '@/common/interceptors/serialize.interceptor';
import type { AppRequest, AuthUser } from '@/common/interfaces/request.interface';
import { appConfig } from '@/core/config';
import { AdminResponseDto } from '@/modules/admins/dto/admin-response.dto';

import { AuthService, type IssuedSession } from './auth.service';
import { LoginDto, TotpCodeDto, Verify2faDto } from './dto/auth.dto';

export const REFRESH_COOKIE = 'rt';
const AUTH_THROTTLE = { default: { limit: 5, ttl: 60_000 } };

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    @Inject(appConfig.KEY) private readonly app: ConfigType<typeof appConfig>,
  ) {}

  @Post('login')
  @Public()
  @Throttle(AUTH_THROTTLE)
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() dto: LoginDto,
    @Req() req: AppRequest,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.auth.login(dto.email, dto.password, req.header('user-agent'));
    if (result.kind === '2fa') return { requires2fa: true, tempToken: result.tempToken };
    return this.sendSession(res, result.session);
  }

  @Post('2fa/verify')
  @Public()
  @Throttle(AUTH_THROTTLE)
  @HttpCode(HttpStatus.OK)
  async verify2fa(
    @Body() dto: Verify2faDto,
    @Req() req: AppRequest,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.sendSession(
      res,
      await this.auth.verifyTwoFactor(dto.tempToken, dto.code, req.header('user-agent')),
    );
  }

  @Post('refresh')
  @Public()
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  async refresh(@Req() req: AppRequest, @Res({ passthrough: true }) res: Response) {
    try {
      return this.sendSession(
        res,
        await this.auth.refresh(this.readCookie(req), req.header('user-agent')),
      );
    } catch (err) {
      res.clearCookie(REFRESH_COOKIE, this.cookieOptions());
      throw err;
    }
  }

  @Post('logout')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Logged out')
  async logout(@Req() req: AppRequest, @Res({ passthrough: true }) res: Response) {
    await this.auth.logout(this.readCookie(req));
    res.clearCookie(REFRESH_COOKIE, this.cookieOptions());
    return null;
  }

  @Get('me')
  @ApiBearerAuth()
  async me(@CurrentUser() user: AuthUser) {
    return serialize(AdminResponseDto, await this.auth.me(user.id));
  }

  @Post('2fa/setup')
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  setup2fa(@CurrentUser() user: AuthUser) {
    return this.auth.setupTwoFactor(user.id);
  }

  @Post('2fa/enable')
  @ApiBearerAuth()
  @Throttle(AUTH_THROTTLE)
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Two-factor authentication is on')
  async enable2fa(@CurrentUser() user: AuthUser, @Body() dto: TotpCodeDto) {
    return serialize(AdminResponseDto, await this.auth.enableTwoFactor(user.id, dto.code));
  }

  @Post('2fa/disable')
  @ApiBearerAuth()
  @Throttle(AUTH_THROTTLE)
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Two-factor authentication is off')
  async disable2fa(@CurrentUser() user: AuthUser, @Body() dto: TotpCodeDto) {
    return serialize(AdminResponseDto, await this.auth.disableTwoFactor(user.id, dto.code));
  }

  private sendSession(res: Response, session: IssuedSession) {
    res.cookie(REFRESH_COOKIE, session.refreshToken, {
      ...this.cookieOptions(),
      maxAge: session.refreshMaxAgeMs,
    });
    return {
      accessToken: session.accessToken,
      expiresIn: session.expiresIn,
      user: serialize(AdminResponseDto, session.admin),
    };
  }

  private readCookie(req: AppRequest): string | undefined {
    const value = (req.cookies as Record<string, unknown> | undefined)?.[REFRESH_COOKIE];
    return typeof value === 'string' && value ? value : undefined;
  }

  /** httpOnly: JS can't read it. Path-scoped: only sent to /auth routes. */
  private cookieOptions(): CookieOptions {
    return {
      httpOnly: true,
      secure: this.app.isProd,
      sameSite: 'strict',
      path: `/${this.app.prefix}/v1/auth`,
    };
  }
}
