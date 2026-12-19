import { DetailRow } from '@/components/DetailRow';
import { useAuth } from '@/contexts/AuthContext';

export function ProfilePage() {
  const { admin } = useAuth();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-semibold">Profile</h1>
        <p className="text-sm text-muted-foreground">The account you are signed in with</p>
      </div>
      <dl className="divide-y divide-border rounded-xl border border-border bg-card px-4 py-2 text-sm">
        <DetailRow label="Email">{admin?.email}</DetailRow>
        <DetailRow label="Email verified">{admin?.emailVerified ? 'Yes' : 'No'}</DetailRow>
        <DetailRow label="Role">Superadmin</DetailRow>
      </dl>
    </div>
  );
}
