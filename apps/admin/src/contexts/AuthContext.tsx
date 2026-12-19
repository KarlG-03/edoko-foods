import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  clearAccessToken,
  clearRefreshToken,
  getAccessToken,
  getRefreshToken,
  setAccessToken,
  setRefreshToken,
} from '@/lib/auth-token';
import { adminFetch, requireApiBaseUrl } from '@/lib/api';
import { redeemSignInLink } from '@/lib/sign-in';

type AdminProfile = {
  email: string;
  emailVerified: boolean;
};

type MeResponse = AdminProfile & { isSuperAdmin: boolean };

type AuthState = {
  token: string | null;
  admin: AdminProfile | null;
  isAuthenticated: boolean;
  profileResolved: boolean;
  signInWithLink: (linkToken: string) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => getAccessToken());
  const [admin, setAdmin] = useState<AdminProfile | null>(null);
  const [profileResolved, setProfileResolved] = useState<boolean>(() => !getAccessToken());

  // Verify the token is for a superadmin. Every path that clears the token
  // (logout, session-expired, the catch below) already resets admin and
  // profileResolved itself, and sign-in/initial state mark the profile
  // unresolved, so this effect only needs to run the verification.
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    void (async () => {
      try {
        const me = await adminFetch<MeResponse>('/api/auth/me');
        if (!me.isSuperAdmin) {
          clearAccessToken();
          clearRefreshToken();
          if (!cancelled) {
            setToken(null);
            setAdmin(null);
          }
        } else if (!cancelled) {
          setAdmin({ email: me.email, emailVerified: me.emailVerified });
        }
      } catch {
        if (!cancelled) {
          clearAccessToken();
          clearRefreshToken();
          setToken(null);
          setAdmin(null);
        }
      } finally {
        if (!cancelled) setProfileResolved(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    const handler = () => {
      clearAccessToken();
      clearRefreshToken();
      setToken(null);
      setAdmin(null);
      setProfileResolved(true);
    };
    window.addEventListener('auth:session-expired', handler);
    return () => window.removeEventListener('auth:session-expired', handler);
  }, []);

  const signInWithLink = useCallback(async (linkToken: string) => {
    const tokens = await redeemSignInLink(linkToken);
    setAccessToken(tokens.access_token);
    setRefreshToken(tokens.refresh_token);
    setToken(tokens.access_token);
    setProfileResolved(false);
  }, []);

  const logout = useCallback(() => {
    const refreshToken = getRefreshToken();
    if (refreshToken) {
      // Best-effort server-side revocation so the refresh token cannot be
      // reused after logout; don't block the UI on the network call.
      void fetch(`${requireApiBaseUrl()}/api/auth/logout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      }).catch(() => {});
    }
    clearAccessToken();
    clearRefreshToken();
    setToken(null);
    setAdmin(null);
    setProfileResolved(true);
  }, []);

  const value = useMemo(
    () => ({ token, admin, isAuthenticated: !!token, profileResolved, signInWithLink, logout }),
    [token, admin, profileResolved, signInWithLink, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
