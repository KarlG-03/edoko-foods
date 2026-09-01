import { Skeleton } from '@repo/ui';
import { CalendarCheck, Search } from 'lucide-react';
import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { MenuCard } from '@/components/MenuCard';
import { publicJson } from '@/lib/api';
import { CATEGORY_LABELS, CATEGORY_ORDER, formatPeso } from '@/lib/format';
import { useCart } from '@/stores/cart';
import type { MenuCategory, MenuItem } from '@/lib/types';

export function MenuPage() {
  const [items, setItems] = useState<MenuItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<MenuCategory | 'all'>('all');

  const { count, total } = useCart();

  useEffect(() => {
    let cancelled = false;
    publicJson<MenuItem[]>('/api/menu')
      .then((data) => !cancelled && setItems(data))
      .catch((err) => !cancelled && setError(err instanceof Error ? err.message : 'Failed to load menu.'));
    return () => {
      cancelled = true;
    };
  }, []);

  const categories = useMemo(() => {
    if (!items) return [];
    const present = new Set(items.map((i) => i.category));
    return CATEGORY_ORDER.filter((c) => present.has(c));
  }, [items]);

  const filtered = useMemo(() => {
    if (!items) return [];
    const q = query.trim().toLowerCase();
    return items.filter((p) => {
      const matchesQuery =
        !q || p.name.toLowerCase().includes(q) || (p.description ?? '').toLowerCase().includes(q);
      const matchesCat = category === 'all' || p.category === category;
      return matchesQuery && matchesCat;
    });
  }, [items, query, category]);

  return (
    <>
      {/* Header band */}
      <section className="bg-canvas-gradient">
        <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
          <p className="text-sm font-semibold uppercase tracking-wide text-gold">The menu</p>
          <h1 className="mt-1 font-display text-4xl font-semibold tracking-tight sm:text-5xl">
            Dishes for your event
          </h1>
          <p className="mt-2 max-w-lg text-muted-foreground">
            Add dishes to your order, then tell us about your event at checkout. Pricing is per serving.
          </p>

          {/* Search */}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search dishes…"
                className="h-12 w-full rounded-full border border-border bg-card pl-11 pr-4 text-sm shadow-soft outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
                aria-label="Search dishes"
              />
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <FilterChip active={category === 'all'} onClick={() => setCategory('all')}>
              All
            </FilterChip>
            {categories.map((c) => (
              <FilterChip key={c} active={category === c} onClick={() => setCategory(c)}>
                {CATEGORY_LABELS[c]}
              </FilterChip>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
        {error && (
          <p className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>
        )}

        {!items && !error && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-80 w-full rounded-2xl" />
            ))}
          </div>
        )}

        {items && filtered.length === 0 && (
          <div className="rounded-2xl border border-dashed border-border py-16 text-center">
            <p className="font-display text-lg font-semibold">No dishes match your search</p>
            <p className="mt-1 text-sm text-muted-foreground">Try a different keyword or clear the filters.</p>
          </div>
        )}

        {items && filtered.length > 0 && (
          <>
            <p className="mb-4 text-sm text-muted-foreground">
              {filtered.length} {filtered.length === 1 ? 'dish' : 'dishes'}
            </p>
            <div className="stagger grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((m) => (
                <MenuCard key={m.id} item={m} />
              ))}
            </div>
          </>
        )}
      </section>

      {/* Sticky order bar */}
      {count > 0 && (
        <div className="fixed inset-x-0 bottom-16 z-30 px-4 sm:bottom-6">
          <Link
            to="/order"
            className="mx-auto flex max-w-md items-center justify-between gap-4 rounded-full bg-sidebar px-5 py-3 text-white shadow-lift transition hover:brightness-110"
          >
            <span className="flex items-center gap-2.5 text-sm font-semibold">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-gold text-gold-foreground">
                <CalendarCheck className="h-4 w-4" />
              </span>
              {count} in your order
            </span>
            <span className="flex items-center gap-2 text-sm font-semibold">
              {formatPeso(total)}
              <span className="rounded-full bg-white/15 px-3 py-1 text-xs">Review →</span>
            </span>
          </Link>
        </div>
      )}
    </>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        'rounded-full border px-4 py-1.5 text-sm font-semibold transition ' +
        (active
          ? 'border-transparent bg-primary text-primary-foreground shadow-soft'
          : 'border-border bg-card text-muted-foreground hover:text-foreground')
      }
    >
      {children}
    </button>
  );
}

export default MenuPage;
