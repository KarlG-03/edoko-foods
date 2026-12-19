import { createHash, randomBytes } from 'crypto';

export function createRawToken(): string {
  return randomBytes(40).toString('hex');
}

/** Only hashes are stored, so a leaked table cannot be used to sign in. */
export function hashToken(rawToken: string): string {
  return createHash('sha256').update(rawToken).digest('hex');
}
