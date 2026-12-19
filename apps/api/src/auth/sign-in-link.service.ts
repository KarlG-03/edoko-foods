import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../database/prisma.service';
import { EmailService } from '../email/email.service';
import { AdminAllowlist, normalizeEmail } from './admin-allowlist';
import { AuthService, type AuthTokenResponse } from './auth.service';
import { createRawToken, hashToken } from './token.util';

export const SIGN_IN_LINK_MINUTES = 15;

/** Sign-in by emailed link: it works once, for SIGN_IN_LINK_MINUTES. */
@Injectable()
export class SignInLinkService {
  private readonly log = new Logger(SignInLinkService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly email: EmailService,
    private readonly allowlist: AdminAllowlist,
    private readonly auth: AuthService,
  ) {}

  /** Returns normally for an address that isn't allowed, so callers can't probe the list. */
  async request(rawEmail: string): Promise<void> {
    const email = normalizeEmail(rawEmail);
    if (!this.allowlist.isAllowed(email)) {
      this.log.warn('Sign-in link refused: address is not in ADMIN_EMAILS');
      return;
    }

    const token = createRawToken();
    const now = Date.now();
    await this.prisma.signInToken.deleteMany({
      where: { expiresAt: { lt: new Date(now) } },
    });
    await this.prisma.signInToken.create({
      data: {
        email,
        tokenHash: hashToken(token),
        expiresAt: new Date(now + SIGN_IN_LINK_MINUTES * 60_000),
      },
    });
    await this.deliver(email, token);
  }

  async redeem(rawToken: string): Promise<AuthTokenResponse> {
    const email = await this.consume(hashToken(rawToken));
    if (!email || !this.allowlist.isAllowed(email)) {
      throw new BadRequestException(
        'This sign-in link has expired or was already used.',
      );
    }
    return this.auth.signInAdmin(email);
  }

  /** Deleting the row is what uses the link up, so two requests can't both succeed. */
  private async consume(tokenHash: string): Promise<string | null> {
    const stored = await this.prisma.signInToken.findUnique({
      where: { tokenHash },
    });
    if (!stored) return null;
    const { count } = await this.prisma.signInToken.deleteMany({
      where: { tokenHash },
    });
    return count === 1 && stored.expiresAt > new Date() ? stored.email : null;
  }

  private async deliver(email: string, token: string): Promise<void> {
    const link = this.buildLink(token);
    if (
      !this.email.isConfigured &&
      this.config.get<string>('NODE_ENV') === 'development'
    ) {
      this.log.log(`Email is not configured. Sign-in link: ${link}`);
      return;
    }
    try {
      await this.email.sendSignInLink(email, link, SIGN_IN_LINK_MINUTES);
    } catch (e) {
      this.log.error(
        `Sign-in email failed: ${e instanceof Error ? e.message : String(e)}`,
      );
      throw new BadGatewayException(
        'We couldn’t send the email. Try again in a minute.',
      );
    }
  }

  private buildLink(token: string): string {
    const adminUrl = this.config.get<string>('ADMIN_APP_URL')?.trim();
    if (!adminUrl) {
      this.log.error('ADMIN_APP_URL is not set; cannot build a sign-in link');
      throw new BadGatewayException('Sign-in by email is not set up yet.');
    }
    return `${adminUrl.replace(/\/$/, '')}/login/verify?token=${token}`;
  }
}
