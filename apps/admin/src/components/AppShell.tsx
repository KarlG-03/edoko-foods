import { Outlet, useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { Button, LogoMark } from '@repo/ui';
import { useAuth } from '@/contexts/AuthContext';

export function AppShell() {
  const { logout, adminEmail } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-10 border-b border-border bg-card/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-3xl items-center gap-3 px-4">
          <LogoMark className="size-9 shrink-0" />
          <p className="font-display text-lg font-semibold">Edoko Foods</p>
          <p className="ml-auto hidden truncate text-sm text-muted-foreground sm:block">
            {adminEmail}
          </p>
          <Button variant="ghost" className="ml-auto h-11 sm:ml-0" onClick={handleLogout}>
            <LogOut /> Sign out
          </Button>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
