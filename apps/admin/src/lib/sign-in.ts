import { publicPost } from '@/lib/api';

export type AuthTokens = {
  access_token: string;
  refresh_token: string;
};

/** Succeeds for any address: the API never says which ones may sign in. */
export function requestSignInLink(email: string): Promise<void> {
  return publicPost('/api/auth/sign-in-link', { email });
}

export function redeemSignInLink(token: string): Promise<AuthTokens> {
  return publicPost('/api/auth/sign-in-link/redeem', { token });
}
