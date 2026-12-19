import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Skeleton } from '@repo/ui';
import { AttentionList } from '@/components/dashboard/AttentionList';
import { SummaryTiles } from '@/components/dashboard/SummaryTiles';
import { LoadError } from '@/components/orders/LoadError';
import { OrderCard } from '@/components/orders/OrderCard';
import { useOrders } from '@/hooks/useOrders';
import { LOOKAHEAD_DAYS, eventsAhead, needsAttention, summarize } from '@/lib/dashboard';
import { formatEventDate, todayIso } from '@/lib/orders';
import type { Order } from '@/lib/types';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="font-display text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function LoadingDashboard() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-24 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-40 w-full rounded-xl" />
    </div>
  );
}

function EventsAhead({ orders, onOpen }: { orders: Order[]; onOpen: (id: string) => void }) {
  if (!orders.length) {
    return (
      <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-muted-foreground">
        No events in the next {LOOKAHEAD_DAYS} days.
      </p>
    );
  }
  return (
    <ul className="space-y-3">
      {orders.map((order) => (
        <li key={order.id}>
          <OrderCard order={order} onOpen={() => onOpen(order.id)} />
        </li>
      ))}
    </ul>
  );
}

function DashboardContent({ orders, today }: { orders: Order[]; today: string }) {
  const navigate = useNavigate();
  const openOrder = (id: string) => navigate(`/orders?order=${encodeURIComponent(id)}`);

  return (
    <div className="space-y-6">
      <SummaryTiles summary={summarize(orders, today)} today={today} />
      <Section title="Needs attention">
        <AttentionList items={needsAttention(orders, today)} onOpen={openOrder} />
      </Section>
      <Section title={`Next ${LOOKAHEAD_DAYS} days`}>
        <EventsAhead orders={eventsAhead(orders, today)} onOpen={openOrder} />
      </Section>
    </div>
  );
}

export function DashboardPage() {
  const { orders, loadState, retry } = useOrders();
  // Read the clock once per visit so every figure on the page agrees on "today".
  const [today] = useState(todayIso);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-semibold">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          {formatEventDate(today, { weekday: 'long', month: 'long', day: 'numeric' })}
        </p>
      </div>
      {loadState === 'loading' && <LoadingDashboard />}
      {loadState === 'error' && <LoadError onRetry={retry} />}
      {loadState === 'ready' && <DashboardContent orders={orders} today={today} />}
    </div>
  );
}
