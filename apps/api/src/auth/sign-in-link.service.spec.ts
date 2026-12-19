import { BadGatewayException, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../database/prisma.service';
import { EmailService } from '../email/email.service';
import { AdminAllowlist } from './admin-allowlist';
import { AuthService } from './auth.service';
import { SignInLinkService } from './sign-in-link.service';
import { hashToken } from './token.util';

type Row = { email: string; tokenHash: string; expiresAt: Date };

const ADMIN = 'owner@example.com';

function makeConfig(values: Record<string, string>): ConfigService {
  return { get: (key: string) => values[key] } as unknown as ConfigService;
}

/** Just enough of the sign_in_tokens table to exercise real token use. */
function makeTokenTable() {
  const rows = new Map<string, Row>();
  return {
    rows,
    create: ({ data }: { data: Row }) => {
      rows.set(data.tokenHash, data);
      return Promise.resolve(data);
    },
    findUnique: ({ where }: { where: { tokenHash: string } }) =>
      Promise.resolve(rows.get(where.tokenHash) ?? null),
    deleteMany: ({ where }: { where: { tokenHash?: string } }) =>
      Promise.resolve({
        count: where.tokenHash && rows.delete(where.tokenHash) ? 1 : 0,
      }),
  };
}

function setup(env: Record<string, string> = {}, isConfigured = true) {
  const config = makeConfig({
    ADMIN_EMAILS: `${ADMIN}, Second@Example.com`,
    ADMIN_APP_URL: 'https://admin.example.com/',
    ...env,
  });
  const table = makeTokenTable();
  const sendSignInLink = jest.fn((to: string, link: string) =>
    Promise.resolve(void [to, link]),
  );
  const signInAdmin = jest.fn().mockResolvedValue({ access_token: 'jwt' });
  const service = new SignInLinkService(
    { signInToken: table } as unknown as PrismaService,
    config,
    { isConfigured, sendSignInLink } as unknown as EmailService,
    new AdminAllowlist(config),
    { signInAdmin } as unknown as AuthService,
  );
  const sentToken = () =>
    new URL(sendSignInLink.mock.calls[0][1]).searchParams.get('token')!;
  return { service, table, sendSignInLink, signInAdmin, sentToken };
}

describe('SignInLinkService', () => {
  it('emails a link to the admin app and stores only the token hash', async () => {
    const { service, table, sendSignInLink, sentToken } = setup();
    await service.request('  OWNER@example.com ');

    const [to, link] = sendSignInLink.mock.calls[0];
    expect(to).toBe(ADMIN);
    expect(link).toMatch(
      /^https:\/\/admin\.example\.com\/login\/verify\?token=/,
    );
    expect([...table.rows.keys()]).toEqual([hashToken(sentToken())]);
  });

  it('sends nothing to an address that is not allowed, without saying so', async () => {
    const { service, table, sendSignInLink } = setup();
    await expect(
      service.request('stranger@example.com'),
    ).resolves.toBeUndefined();
    expect(sendSignInLink).not.toHaveBeenCalled();
    expect(table.rows.size).toBe(0);
  });

  it('allows nobody when ADMIN_EMAILS is empty', async () => {
    const { service, sendSignInLink } = setup({ ADMIN_EMAILS: '' });
    await service.request(ADMIN);
    expect(sendSignInLink).not.toHaveBeenCalled();
  });

  it('signs in once per link', async () => {
    const { service, signInAdmin, sentToken } = setup();
    await service.request('second@example.com');

    await service.redeem(sentToken());
    expect(signInAdmin).toHaveBeenCalledWith('second@example.com');
    await expect(service.redeem(sentToken())).rejects.toThrow(
      BadRequestException,
    );
    expect(signInAdmin).toHaveBeenCalledTimes(1);
  });

  it('refuses expired and unknown links', async () => {
    const { service, table, signInAdmin, sentToken } = setup();
    await service.request(ADMIN);
    table.rows.get(hashToken(sentToken()))!.expiresAt = new Date(
      Date.now() - 1,
    );

    await expect(service.redeem(sentToken())).rejects.toThrow(
      BadRequestException,
    );
    await expect(service.redeem('nope')).rejects.toThrow(BadRequestException);
    expect(signInAdmin).not.toHaveBeenCalled();
  });

  it('reports a failed send so the form can show it', async () => {
    const { service, sendSignInLink } = setup();
    sendSignInLink.mockRejectedValue(new Error('provider down'));
    await expect(service.request(ADMIN)).rejects.toThrow(BadGatewayException);
  });

  it('skips the email only in development while email is not configured', async () => {
    const dev = setup({ NODE_ENV: 'development' }, false);
    await dev.service.request(ADMIN);
    expect(dev.sendSignInLink).not.toHaveBeenCalled();

    const prod = setup({ NODE_ENV: 'production' }, false);
    await prod.service.request(ADMIN);
    expect(prod.sendSignInLink).toHaveBeenCalled();
  });
});
