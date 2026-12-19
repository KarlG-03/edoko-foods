import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../database/prisma.service';
import { AdminAllowlist } from './admin-allowlist';
import { AuthService } from './auth.service';
import { JwtStrategy } from './jwt.strategy';

const config = {
  get: (key: string) =>
    ({ ADMIN_EMAILS: 'owner@example.com', JWT_SECRET: 'test' })[key],
} as unknown as ConfigService;
const allowlist = new AdminAllowlist(config);

function setup(email: string) {
  const refreshToken = {
    findUnique: jest.fn().mockResolvedValue({
      id: 'r1',
      revokedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
      user: { id: 'u1', email, emailVerifiedAt: new Date() },
    }),
    update: jest.fn(),
    create: jest.fn(),
  };
  const service = new AuthService(
    { refreshToken } as unknown as PrismaService,
    { signAsync: () => Promise.resolve('jwt') } as unknown as JwtService,
    allowlist,
  );
  return { service, refreshToken };
}

describe('sessions follow ADMIN_EMAILS', () => {
  it('refreshes a session for an allowed address', async () => {
    const { service, refreshToken } = setup('owner@example.com');
    const tokens = await service.refresh('raw');
    expect(tokens.access_token).toBe('jwt');
    expect(refreshToken.update).toHaveBeenCalled();
  });

  it('refuses to refresh once the address is removed', async () => {
    const { service, refreshToken } = setup('former@example.com');
    await expect(service.refresh('raw')).rejects.toThrow(UnauthorizedException);
    expect(refreshToken.create).not.toHaveBeenCalled();
  });

  it('refuses an access token once the address is removed', () => {
    const strategy = new JwtStrategy(config, allowlist);
    expect(
      strategy.validate({ sub: 'u1', email: 'owner@example.com' }).userId,
    ).toBe('u1');
    expect(() =>
      strategy.validate({ sub: 'u2', email: 'former@example.com' }),
    ).toThrow(UnauthorizedException);
  });
});
