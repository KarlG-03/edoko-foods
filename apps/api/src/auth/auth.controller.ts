import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { PublicRoute } from '../common/decorators/public-route.decorator';
import { AuthService } from './auth.service';
import { RedeemSignInLinkDto } from './dto/redeem-sign-in-link.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { RequestSignInLinkDto } from './dto/request-sign-in-link.dto';
import { SignInLinkService } from './sign-in-link.service';

type JwtRequestUser = {
  userId: string;
  email?: string;
  emailVerified?: boolean;
};

// Stricter rate limit for auth endpoints: 10 attempts per minute per IP
const AUTH_THROTTLE = { default: { ttl: 60_000, limit: 10 } };

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly signInLinks: SignInLinkService,
  ) {}

  @PublicRoute()
  @Throttle(AUTH_THROTTLE)
  @Post('sign-in-link')
  @HttpCode(HttpStatus.ACCEPTED)
  requestSignInLink(@Body() dto: RequestSignInLinkDto) {
    return this.signInLinks.request(dto.email);
  }

  @PublicRoute()
  @Throttle(AUTH_THROTTLE)
  @Post('sign-in-link/redeem')
  @HttpCode(HttpStatus.OK)
  redeemSignInLink(@Body() dto: RedeemSignInLinkDto) {
    return this.signInLinks.redeem(dto.token);
  }

  @Get('me')
  me(@Req() req: Request & { user: JwtRequestUser }) {
    return this.auth.getMe(req.user.userId);
  }

  @Delete('me')
  @HttpCode(HttpStatus.NO_CONTENT)
  deleteMe(@Req() req: Request & { user: JwtRequestUser }) {
    return this.auth.deleteAccount(req.user.userId);
  }

  @PublicRoute()
  @Throttle(AUTH_THROTTLE)
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  refresh(@Body() dto: RefreshTokenDto) {
    return this.auth.refresh(dto.refreshToken);
  }

  // Public because the refresh token is the credential, and the access token
  // has often expired by the time someone signs out.
  @PublicRoute()
  @Throttle(AUTH_THROTTLE)
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  logout(@Body() dto: RefreshTokenDto) {
    return this.auth.logout(dto.refreshToken);
  }
}
