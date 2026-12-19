import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../database/prisma.service';
import { AdminAllowlist } from './admin-allowlist';
import { createRawToken, hashToken } from './token.util';

const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;

type TokenUser = {
  id: string;
  email: string;
  emailVerifiedAt: Date | null;
};

export type AuthTokenResponse = {
  access_token: string;
  refresh_token: string;
  emailVerified: boolean;
};

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly allowlist: AdminAllowlist,
  ) {}

  /**
   * Starts a session for an allowlisted address whose owner has just proved
   * they can read its mail. The first sign-in creates the account.
   */
  async signInAdmin(email: string): Promise<AuthTokenResponse> {
    const user = await this.prisma.user.upsert({
      where: { email },
      update: { isSuperAdmin: true, emailVerifiedAt: new Date() },
      create: { email, isSuperAdmin: true, emailVerifiedAt: new Date() },
    });
    return this.issueTokens(user);
  }

  async getMe(userId: string): Promise<{
    email: string;
    emailVerified: boolean;
    canDeleteAccount: boolean;
    isSuperAdmin: boolean;
  }> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException();
    }

    return {
      email: user.email,
      emailVerified: !!user.emailVerifiedAt,
      canDeleteAccount: true,
      isSuperAdmin: user.isSuperAdmin,
    };
  }

  async deleteAccount(userId: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });
    if (!user) {
      throw new UnauthorizedException();
    }

    await this.prisma.user.delete({ where: { id: userId } });
  }

  async refresh(rawToken: string): Promise<AuthTokenResponse> {
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: hashToken(rawToken) },
      include: { user: true },
    });

    if (
      !stored ||
      stored.revokedAt ||
      stored.expiresAt < new Date() ||
      !this.allowlist.isAllowed(stored.user.email)
    ) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    });

    return this.issueTokens(stored.user);
  }

  async logout(rawToken: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash: hashToken(rawToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async revokeAllTokensForUser(userId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  private async issueTokens(user: TokenUser): Promise<AuthTokenResponse> {
    const emailVerified = !!user.emailVerifiedAt;
    const access_token = await this.jwt.signAsync({
      sub: user.id,
      email: user.email,
      emailVerified,
    });

    const refresh_token = createRawToken();
    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(refresh_token),
        expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
      },
    });

    return { access_token, refresh_token, emailVerified };
  }
}
