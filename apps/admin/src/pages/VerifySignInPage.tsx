import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@repo/ui';
import { AuthCard } from '@/components/AuthCard';
import { useAuth } from '@/contexts/AuthContext';
import { errorMessage } from '@/lib/api';

/** Where the emailed link lands: trades its one-time token for a session. */
export function VerifySignInPage() {
  const { signInWithLink } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const token = params.get('token');
  const [error, setError] = useState(token ? '' : 'This sign-in link is incomplete.');
  // The token works once, so StrictMode's second effect run must not resend it.
  const started = useRef(false);

  useEffect(() => {
    if (!token || started.current) return;
    started.current = true;
    signInWithLink(token).then(
      () => navigate('/dashboard', { replace: true }),
      (err: unknown) => setError(errorMessage(err, 'We couldn’t sign you in.')),
    );
  }, [token, signInWithLink, navigate]);

  if (!error) {
    return (
      <AuthCard description="Signing you in…">
        <div className="mx-auto h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </AuthCard>
    );
  }

  return (
    <AuthCard description="We couldn’t sign you in">
      <p role="alert" className="text-center text-sm text-destructive">
        {error}
      </p>
      <Button asChild className="h-11 w-full">
        <Link to="/login" replace>
          Get a new link
        </Link>
      </Button>
    </AuthCard>
  );
}
