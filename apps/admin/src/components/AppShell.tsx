import { Suspense, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  ClipboardList,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  TrendingUp,
  UtensilsCrossed,
  Users,
  X,
} from 'lucide-react';
import { LogoMark } from '@repo/ui';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import { NotificationBell } from './NotificationBell';

const navItems = [
  { to: '/dashboard', icon: BarChart3, label: 'Dashboard' },
  { to: '/menu', icon: UtensilsCrossed, label: 'Menu' },
  { to: '/orders', icon: ClipboardList, label: 'Orders' },
  { to: '/analytics', icon: TrendingUp, label: 'Analytics' },
  { to: '/notification-settings', icon: Bell, label: 'Notifications' },
  { to: '/users', icon: Users, label: 'Users' },
];

function SidebarNav({
  collapsed = false,
  onNav,
  adminEmail,
  onLogout,
}: {
  collapsed?: boolean;
  onNav?: () => void;
  adminEmail: string | null;
  onLogout: () => void;
}) {
  return (
    <>
      <nav className="flex-1 space-y-1 p-3">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNav}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-2.5 rounded-lg py-2 text-sm font-medium transition-colors',
                collapsed ? 'justify-center px-2' : 'px-3',
                isActive
                  ? 'bg-sidebar-accent text-white shadow-soft'
                  : 'text-sidebar-foreground/75 hover:bg-sidebar-accent/50 hover:text-white',
              )
            }
            title={collapsed ? label : undefined}
          >
            <Icon className="size-4 shrink-0" />
            {!collapsed && <span>{label}</span>}
          </NavLink>
        ))}
      </nav>

      <div className={cn('space-y-1 border-t border-sidebar-border p-3', collapsed && 'items-center')}>
        {adminEmail && !collapsed && (
          <p className="truncate px-3 py-1 text-xs text-sidebar-foreground/50">{adminEmail}</p>
        )}
        <button
          type="button"
          onClick={onLogout}
          className={cn(
            'flex w-full items-center gap-2.5 rounded-lg py-2 text-sm font-medium text-sidebar-foreground/75 transition-colors hover:bg-sidebar-accent/50 hover:text-white',
            collapsed ? 'justify-center px-2' : 'px-3',
          )}
          title={collapsed ? 'Sign out' : undefined}
        >
          <LogOut className="size-4 shrink-0" />
          {!collapsed && <span>Sign out</span>}
        </button>
      </div>
    </>
  );
}

export function AppShell() {
  const { logout, adminEmail } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="flex h-dvh bg-background">
      {/* Mobile overlay backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 sm:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Mobile slide-in drawer */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-sidebar text-sidebar-foreground transition-transform duration-200 sm:hidden',
          mobileOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex items-center justify-between border-b border-sidebar-border px-4 py-4">
          <div className="flex items-center gap-2.5">
            <LogoMark className="h-8 w-8 shrink-0" />
            <div className="leading-tight">
              <p className="font-display text-sm font-semibold text-white">Edoko Foods</p>
              <p className="text-[0.65rem] uppercase tracking-wide text-sidebar-foreground/60">Admin Console</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-sidebar-foreground/60 hover:text-white"
            aria-label="Close menu"
          >
            <X className="size-4" />
          </button>
        </div>
        <SidebarNav adminEmail={adminEmail} onLogout={handleLogout} onNav={() => setMobileOpen(false)} />
      </aside>

      {/* Desktop sidebar */}
      <aside
        className={cn(
          'hidden sm:flex flex-none flex-col bg-sidebar text-sidebar-foreground transition-[width] duration-200',
          collapsed ? 'w-14' : 'w-60',
        )}
      >
        <div
          className={cn(
            'flex items-center border-b border-sidebar-border px-4 py-4',
            collapsed ? 'justify-center px-2' : 'gap-2.5',
          )}
        >
          <LogoMark className="h-9 w-9 shrink-0" />
          {!collapsed && (
            <div className="leading-tight overflow-hidden">
              <p className="font-display text-base font-semibold text-white truncate">Edoko Foods</p>
              <p className="text-[0.7rem] uppercase tracking-wide text-sidebar-foreground/60">Admin Console</p>
            </div>
          )}
        </div>
        <SidebarNav collapsed={collapsed} adminEmail={adminEmail} onLogout={handleLogout} />
      </aside>

      {/* Main area */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex h-14 items-center border-b border-border bg-card/60 px-4 backdrop-blur sm:px-5">
          {/* Mobile hamburger */}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="mr-3 rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground sm:hidden"
            aria-label="Open menu"
          >
            <Menu className="size-5" />
          </button>

          {/* Desktop collapse toggle */}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="hidden sm:flex mr-2 rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
          </button>

          <div className="flex-1" />
          <NotificationBell />
        </header>

        <main className="flex-1 overflow-auto">
          {/* Keeps the shell visible while a lazy-loaded route chunk downloads. */}
          <Suspense fallback={null}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
