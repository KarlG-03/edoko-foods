import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Button, Input } from '@repo/ui';
import { AuthCard } from '@/components/AuthCard';
import { useAuth } from '@/contexts/AuthContext';
import { errorMessage } from '@/lib/api';
import { requestSignInLink } from '@/lib/sign-in';

function LinkSent({ email, onReset }: { email: string; onReset: () => void }) {
  return (
    <div className="space-y-4" role="status">
      <div className="space-y-1.5 text-center">
        <p className="font-medium">Check your email</p>
        <p className="text-sm break-words text-muted-foreground">
          If <span className="font-medium text-foreground">{email}</span> can sign in, a link is on its way. It
          works once, for the next 15 minutes.
        </p>
      </div>
      <Button variant="outline" className="h-11 w-full" onClick={onReset}>
        Use a different email
      </Button>
    </div>
  );
}

function EmailForm({ onSent }: { onSent: (email: string) => void }) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSending(true);
    try {
      await requestSignInLink(email);
      onSent(email);
    } catch (err) {
      setError(errorMessage(err, 'We couldn’t send the link. Try again in a minute.'));
      setSending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <label className="text-sm font-medium" htmlFor="email">
          Email
        </label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          className="h-11"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" className="h-11 w-full" disabled={sending}>
        {sending ? 'Sending…' : 'Email me a sign-in link'}
      </Button>
    </form>
  );
}

export function LoginPage() {
  const { isAuthenticated } = useAuth();
  const [sentTo, setSentTo] = useState<string | null>(null);

  if (isAuthenticated) return <Navigate to="/dashboard" replace />;

  return (
    <AuthCard description="Sign in to manage your orders">
      {sentTo ? <LinkSent email={sentTo} onReset={() => setSentTo(null)} /> : <EmailForm onSent={setSentTo} />}
    </AuthCard>
  );
}
