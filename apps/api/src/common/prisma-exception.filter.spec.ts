import { ArgumentsHost } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaExceptionFilter } from './prisma-exception.filter';

function makeError(code: string): Prisma.PrismaClientKnownRequestError {
  return new Prisma.PrismaClientKnownRequestError('boom', {
    code,
    clientVersion: 'test',
  });
}

function makeHost() {
  const json = jest.fn();
  const status = jest.fn().mockReturnValue({ json });
  const host = {
    switchToHttp: () => ({ getResponse: () => ({ status }) }),
  } as unknown as ArgumentsHost;
  return { host, status, json };
}

describe('PrismaExceptionFilter', () => {
  const filter = new PrismaExceptionFilter();

  it.each([
    ['P2002', 409],
    ['P2003', 409],
    ['P2025', 404],
    ['P9999', 500],
  ])('maps Prisma %s to HTTP %d', (code, expectedStatus) => {
    const { host, status } = makeHost();
    filter.catch(makeError(code), host);
    expect(status).toHaveBeenCalledWith(expectedStatus);
  });

  it('never leaks Prisma error details to the client', () => {
    const { host, json } = makeHost();
    filter.catch(makeError('P9999'), host);
    const calls = json.mock.calls as unknown as Array<[{ message: string }]>;
    const body = calls[0][0];
    expect(body.message).not.toContain('boom');
  });
});
