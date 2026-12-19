import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AdminAllowlist } from './admin-allowlist';

export type AccessTokenPayload = {
  sub: string;
  email?: string;
  emailVerified?: boolean;
  userType?: 'lender' | 'borrower';
};

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    config: ConfigService,
    private readonly allowlist: AdminAllowlist,
  ) {
    const secret = config.get<string>('JWT_SECRET');
    if (!secret) {
      throw new Error('JWT_SECRET is not set');
    }
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: secret,
    });
  }

  validate(payload: AccessTokenPayload) {
    // Checked on every request, so removing an address from ADMIN_EMAILS ends
    // its sessions instead of waiting for the access token to expire.
    if (!payload?.sub || !this.allowlist.isAllowed(payload.email ?? '')) {
      throw new UnauthorizedException();
    }
    return {
      userId: payload.sub,
      email: payload.email,
      emailVerified: payload.emailVerified ?? false,
      userType: payload.userType ?? 'lender',
    };
  }
}
