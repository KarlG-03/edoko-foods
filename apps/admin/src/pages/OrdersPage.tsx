import { useCallback, useEffect, useState } from 'react';
import { Button, Card, CardContent, CardHeader, CardTitle } from '@repo/ui';
import { CalendarClock, ChevronDown, ChevronUp } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { adminFetch } from '@/lib/api';
import type { Order, OrderStatus } from '@/lib/types';

const STATUS_COLORS: Record<OrderStatus, string> = {
  PENDING: 'bg-yellow-100 text-yellow-800',
  CONFIRMED: 'bg-blue-100 text-blue-800',
  IN_PROGRESS: 'bg-orange-100 text-orange-800',
  COMPLETED: 'bg-green-100 text-green-800',
  CANCELLED: 'bg-red-100 text-red-800',
};

const ALL_STATUSES: OrderStatus[] = ['PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'];

type FilterMode = 'all' | 'upcoming' | OrderStatus;

function daysUntil(dateStr: string): number {
  return Math.ceil((new Date(dateStr).getTime() - Date.now()) / 86_400_000);
}

function DaysUntilBadge({ dateStr }: { dateStr: string }) {
  const days = daysUntil(dateStr);
  if (days < 0) return null;
  const urgent = days <= 3;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${
        urgent ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'
      }`}
    >
      <CalendarClock className="size-3" />
      {days === 0 ? 'Today' : `in ${days}d`}
    </span>
  );
}

function FilterChip({
  label,
  active,
  count,
  onClick,
}: {
  label: string;
  active: boolean;
  count?: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
        active
          ? 'border-transparent bg-primary text-primary-foreground shadow-sm'
          : 'border-border bg-card text-muted-foreground hover:text-foreground'
      }`}
    >
      {label}
      {count !== undefined && (
        <span
          className={`rounded-full px-1.5 py-px text-[10px] font-bold ${
            active ? 'bg-white/20' : 'bg-muted'
          }`}
        >
          {count}
        </span>
      )}
    </button>
  );
}

export function OrdersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [orders, setOrders] = useState<Order[]>([]);
  const [allOrders, setAllOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const initialFilter: FilterMode =
    searchParams.get('upcoming') === 'true'
      ? 'upcoming'
      : (searchParams.get('status') as OrderStatus | null) ?? 'all';

  const [filter, setFilter] = useState<FilterMode>(initialFilter);

  // Always load all orders once, then filter client-side for counts
  useEffect(() => {
    adminFetch<Order[]>('/api/orders')
      .then(setAllOrders)
      .catch(() => {});
  }, []);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      let qs = '';
      if (filter === 'upcoming') qs = '?upcoming=true';
      else if (filter !== 'all') qs = `?status=${filter}`;
      const data = await adminFetch<Order[]>(`/api/orders${qs}`);
      setOrders(data);
    } catch {
      // handled silently
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => { loadOrders(); }, [loadOrders]);

  function setFilterAndParams(f: FilterMode) {
    setFilter(f);
    setExpandedId(null);
    if (f === 'upcoming') setSearchParams({ upcoming: 'true' });
    else if (f === 'all') setSearchParams({});
    else setSearchParams({ status: f });
  }

  async function updateStatus(orderId: string, status: OrderStatus) {
    try {
      await adminFetch(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await loadOrders();
      // refresh all-orders counts
      adminFetch<Order[]>('/api/orders').then(setAllOrders).catch(() => {});
    } catch {
      // handled silently
    }
  }

  const upcomingCount = allOrders.filter(
    (o) => new Date(o.eventDate) > new Date() && o.status !== 'CANCELLED',
  ).length;

  const statusCounts = ALL_STATUSES.reduce<Record<string, number>>((acc, s) => {
    acc[s] = allOrders.filter((o) => o.status === s).length;
    return acc;
  }, {});

  const filterLabel =
    filter === 'all' ? 'All Orders' :
    filter === 'upcoming' ? 'Upcoming Events' :
    filter.replace('_', ' ');

  return (
    <div className="p-4 sm:p-6 space-y-4 sm:space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">Orders</h1>
        <p className="text-sm text-muted-foreground">
          {loading ? '—' : orders.length} {filterLabel.toLowerCase()}
        </p>
      </div>

      {/* Filter chips */}
      <div className="flex flex-wrap gap-2">
        <FilterChip label="All" active={filter === 'all'} count={allOrders.length} onClick={() => setFilterAndParams('all')} />
        <FilterChip
          label="Upcoming"
          active={filter === 'upcoming'}
          count={upcomingCount}
          onClick={() => setFilterAndParams('upcoming')}
        />
        <div className="h-6 w-px bg-border self-center mx-1" />
        {ALL_STATUSES.map((s) => (
          <FilterChip
            key={s}
            label={s.replace('_', ' ')}
            active={filter === s}
            count={statusCounts[s]}
            onClick={() => setFilterAndParams(s)}
          />
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => <div key={i} className="h-20 animate-pulse rounded-xl bg-muted" />)}
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border py-14 text-center text-sm text-muted-foreground">
          No orders found for this filter.
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => {
            const expanded = expandedId === order.id;
            const isFuture = new Date(order.eventDate) > new Date();
            return (
              <Card key={order.id}>
                <CardContent className="p-4">
                  <div
                    className="flex cursor-pointer items-start gap-3 sm:items-center sm:gap-4"
                    onClick={() => setExpandedId(expanded ? null : order.id)}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium">{order.customerName}</p>
                        <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_COLORS[order.status]}`}>
                          {order.status.replace('_', ' ')}
                        </span>
                        {isFuture && order.status !== 'CANCELLED' && (
                          <DaysUntilBadge dateStr={order.eventDate} />
                        )}
                      </div>
                      <p className="mt-0.5 text-sm text-muted-foreground line-clamp-1">
                        {new Date(order.eventDate).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })}
                        {' at '}{order.eventTime} · {order.eventLocation}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <p className="font-semibold text-sm sm:text-base">₱{order.totalAmount.toLocaleString()}</p>
                      {expanded ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
                    </div>
                  </div>

                  {expanded && (
                    <div className="mt-4 space-y-4 border-t pt-4">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <Card>
                          <CardHeader className="pb-2">
                            <CardTitle className="text-sm">Contact</CardTitle>
                          </CardHeader>
                          <CardContent className="text-sm space-y-1">
                            <p>{order.customerName}</p>
                            <p>{order.customerEmail}</p>
                            <p>{order.customerPhone}</p>
                          </CardContent>
                        </Card>
                        <Card>
                          <CardHeader className="pb-2">
                            <CardTitle className="text-sm">Event</CardTitle>
                          </CardHeader>
                          <CardContent className="text-sm space-y-1">
                            <p>{new Date(order.eventDate).toLocaleDateString('en-PH', { month: 'long', day: 'numeric', year: 'numeric' })} at {order.eventTime}</p>
                            <p>{order.eventLocation}</p>
                            <p>{order.guestCount} guests</p>
                            {order.specialRequests && (
                              <p className="text-muted-foreground">{order.specialRequests}</p>
                            )}
                          </CardContent>
                        </Card>
                      </div>

                      <div>
                        <h4 className="mb-2 text-sm font-medium">Items</h4>
                        <div className="rounded-lg border text-sm">
                          {order.items.map((item) => (
                            <div key={item.id} className="flex items-center justify-between border-b px-3 py-2 last:border-0">
                              <span>{item.menuItem.name} &times; {item.quantity}</span>
                              <span>₱{item.subtotal.toLocaleString()}</span>
                            </div>
                          ))}
                          <div className="flex items-center justify-between bg-muted/50 px-3 py-2 font-medium">
                            <span>Total</span>
                            <span>₱{order.totalAmount.toLocaleString()}</span>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <span className="text-sm text-muted-foreground">Update status:</span>
                        <div className="flex flex-wrap gap-2">
                          {ALL_STATUSES.map((s) => (
                            <Button
                              key={s}
                              size="sm"
                              variant={order.status === s ? 'default' : 'outline'}
                              className="text-xs"
                              onClick={() => updateStatus(order.id, s)}
                            >
                              {s.replace('_', ' ')}
                            </Button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
