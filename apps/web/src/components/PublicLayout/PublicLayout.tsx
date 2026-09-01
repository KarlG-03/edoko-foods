import { useState } from 'react';
import { Logo } from '@repo/ui';
import {
  CalendarCheck,
  Globe,
  Home,
  Mail,
  MapPin,
  Menu,
  Phone,
  Share2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { BRAND } from '@/config';
import { useCart } from '@/stores/cart';
import { cn } from '@/lib/utils';

const navItems = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/menu', label: 'Menu', icon: UtensilsCrossed, end: false },
];

export function PublicLayout() {
  const count = useCart().count;
  const { pathname } = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      {/* Mobile menu overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 sm:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Mobile menu drawer (top sheet) */}
      <div
        className={cn(
          'fixed inset-x-0 top-0 z-50 flex flex-col bg-card border-b border-border shadow-lg transition-transform duration-200 sm:hidden',
          mobileMenuOpen ? 'translate-y-0' : '-translate-y-full',
        )}
      >
        <div className="flex items-center justify-between px-4 py-4 border-b border-border">
          <Logo />
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-2 text-muted-foreground hover:text-foreground"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="flex flex-col gap-1 p-3">
          {navItems.map(({ to, label, icon: Icon, end }) => {
            const active = end ? pathname === to : pathname.startsWith(to);
            return (
              <Link
                key={to}
                to={to}
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  'flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-colors',
                  active ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:text-foreground hover:bg-muted',
                )}
              >
                <Icon className="h-4 w-4" />
                {label}
              </Link>
            );
          })}
          <Link
            to="/order"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-primary-foreground bg-primary transition-colors hover:brightness-110 mt-1"
          >
            <CalendarCheck className="h-4 w-4" />
            Order Now
            {count > 0 && (
              <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1 text-[0.6875rem] font-bold text-gold-foreground">
                {count}
              </span>
            )}
          </Link>
        </nav>
      </div>

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-border glass">
        <nav className="mx-auto flex w-full max-w-6xl items-center gap-4 px-4 py-3 sm:px-6">
          <Link to="/" className="shrink-0" aria-label={`${BRAND.name} home`}>
            <Logo />
          </Link>

          {/* Desktop nav links */}
          <div className="ml-auto hidden items-center gap-1 sm:flex">
            {navItems.slice(1).map(({ to, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  'rounded-full px-4 py-2 text-sm font-semibold transition-colors ' +
                  (isActive
                    ? 'bg-primary/12 text-primary'
                    : 'text-muted-foreground hover:text-foreground')
                }
              >
                {label}
              </NavLink>
            ))}
          </div>

          {/* Desktop Order CTA */}
          <Link
            to="/order"
            className="relative ml-auto hidden h-10 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-soft transition hover:shadow-glow hover:brightness-110 sm:ml-0 sm:inline-flex"
          >
            <CalendarCheck className="h-4 w-4" />
            <span>Order</span>
            {count > 0 && (
              <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1 text-[0.6875rem] font-bold text-gold-foreground ring-2 ring-background">
                {count}
              </span>
            )}
          </Link>

          {/* Mobile hamburger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="ml-auto rounded-lg p-2 text-muted-foreground hover:text-foreground sm:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
        </nav>
      </header>

      <main className="flex-1 pb-20 sm:pb-0">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="mt-10 bg-sidebar text-sidebar-foreground">
        <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <div className="sm:col-span-2 lg:col-span-1">
            <Logo textClassName="text-white" />
            <p className="mt-3 max-w-xs text-sm text-sidebar-foreground/70">{BRAND.blurb}</p>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">Explore</h3>
            <ul className="mt-3 space-y-2 text-sm text-sidebar-foreground/70">
              <li><Link to="/menu" className="hover:text-white">Full menu</Link></li>
              <li><Link to="/order" className="hover:text-white">Place an order</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">Get in touch</h3>
            <ul className="mt-3 space-y-2 text-sm text-sidebar-foreground/70">
              <li className="flex items-center gap-2"><MapPin className="h-4 w-4" /> {BRAND.location}</li>
              <li className="flex items-center gap-2"><Phone className="h-4 w-4" /> {BRAND.phone}</li>
              <li className="flex items-center gap-2"><Mail className="h-4 w-4" /> {BRAND.email}</li>
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">Follow</h3>
            <div className="mt-3 flex gap-2">
              <a
                href={BRAND.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-medium text-white hover:bg-white/20"
              >
                <Globe className="h-4 w-4" /> Facebook
              </a>
              <a
                href={BRAND.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center rounded-full bg-white/10 px-3 py-2 text-white hover:bg-white/20"
                aria-label="Instagram"
              >
                <Share2 className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>
        <div className="border-t border-sidebar-border">
          <p className="mx-auto w-full max-w-6xl px-4 py-5 text-xs text-sidebar-foreground/60 sm:px-6">
            © {new Date().getFullYear()} {BRAND.name} — {BRAND.tagline}, {BRAND.location}. All rights reserved.
          </p>
        </div>
      </footer>

      {/* Mobile bottom nav */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border glass sm:hidden">
        <div className="mx-auto flex max-w-md items-stretch justify-around">
          {navItems.map(({ to, label, icon: Icon, end }) => {
            const active = end ? pathname === to : pathname.startsWith(to);
            return (
              <Link
                key={to}
                to={to}
                className={
                  'flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[0.6875rem] font-medium transition-colors ' +
                  (active ? 'text-primary' : 'text-muted-foreground')
                }
              >
                <Icon className="h-5 w-5" />
                {label}
              </Link>
            );
          })}
          <Link
            to="/order"
            className={
              'relative flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[0.6875rem] font-medium transition-colors ' +
              (pathname.startsWith('/order') ? 'text-primary' : 'text-muted-foreground')
            }
          >
            <CalendarCheck className="h-5 w-5" />
            Order
            {count > 0 && (
              <span className="absolute right-1/4 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-gold px-1 text-[0.625rem] font-bold text-gold-foreground">
                {count}
              </span>
            )}
          </Link>
        </div>
      </nav>
    </div>
  );
}

export default PublicLayout;
