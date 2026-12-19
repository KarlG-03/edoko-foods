import { NavLink, Outlet } from 'react-router-dom';
import { ClipboardList, LayoutDashboard } from 'lucide-react';
import { LogoMark } from '@repo/ui';
import { ProfileMenu } from '@/components/ProfileMenu';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/orders', label: 'Orders', icon: ClipboardList },
];

function MainNav() {
  return (
    <nav aria-label="Main" className="mx-auto flex max-w-3xl gap-1 px-4">
      {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            cn(
              'flex h-11 items-center gap-2 border-b-2 px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
              isActive
                ? 'border-primary text-foreground'
                : 'border-transparent text-muted-foreground hover:text-foreground',
            )
          }
        >
          <Icon className="size-4" aria-hidden="true" />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

export function AppShell() {
  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-10 border-b border-border bg-card/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-3xl items-center gap-3 px-4">
          <LogoMark className="size-9 shrink-0" />
          <p className="font-display text-lg font-semibold">Edoko Foods</p>
          <div className="ml-auto">
            <ProfileMenu />
          </div>
        </div>
        <MainNav />
      </header>
      <main className="mx-auto max-w-3xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
