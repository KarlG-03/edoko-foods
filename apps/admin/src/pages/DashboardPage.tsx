import { useEffect, useState } from 'react';
import {
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Loader2,
  TrendingUp,
  UtensilsCrossed,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, Skeleton } from '@repo/ui';
import { Link } from 'react-router-dom';
import { adminFetch } from '@/lib/api';
import type { AdminStats, OrderStatus, RecentOrder } from '@/lib/types';

// ─── Status badge ─────────────────────────────────────────────────────────────
const STATUS_STYLES: Record<OrderStatus, string> = {
  PENDING: 'bg-yellow-100 text-yellow-800',
  CONFIRMED: 'bg-blue-100 text-blue-800',
  IN_PROGRESS: 'bg-orange-100 text-orange-800',
  COMPLETED: 'bg-green-100 text-green-800',
  CANCELLED: 'bg-red-100 text-red-800',
};

function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[status]}`}>
      {status.replace('_', ' ')}
    </span>
  );
}

// ─── Clickable KPI card ───────────────────────────────────────────────────────
type KpiCardProps = {
  title: string;
  value: string | number | null;
  icon: React.ReactNode;
  accent?: string;
  sub?: string;
  to: string;
};

function KpiCard({ title, value, icon, accent = 'text-foreground', sub, to }: KpiCardProps) {
  return (
    <Link to={to} className="group block">
      <Card className="transition-shadow hover:shadow-md cursor-pointer">
        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
          <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
          <div className="flex items-center gap-1 text-muted-foreground">
            {icon}
            <ChevronRight className="size-3 opacity-0 -translate-x-1 transition-all group-hover:opacity-100 group-hover:translate-x-0" />
          </div>
        </CardHeader>
        <CardContent>
          {value === null ? (
            <Skeleton className="h-8 w-24" />
          ) : (
            <>
              <p className={`text-2xl font-bold tabular-nums ${accent}`}>{value}</p>
              {sub && <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>}
            </>
          )}
        </CardContent>
      </Card>
    </Link>
  );
}

// ─── Recent orders row ────────────────────────────────────────────────────────
function RecentOrderRow({ order }: { order: RecentOrder }) {
  const eventDate = new Date(order.eventDate).toLocaleDateString('en-PH', {
    month: 'short', day: 'numeric', year: 'numeric',
  });

  return (
    <div className="flex items-start gap-3 rounded-xl border border-border bg-card p-3 sm:items-center sm:gap-4 sm:p-4">
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-semibold">{order.customerName}</p>
          <StatusBadge status={order.status} />
        </div>
        <p className="mt-0.5 text-xs text-muted-foreground line-clamp-1">
          {eventDate} · {order.eventLocation} · {order.guestCount} guests
        </p>
      </div>
      <p className="shrink-0 text-sm font-semibold tabular-nums">
        ₱{order.totalAmount.toLocaleString()}
      </p>
    </div>
  );
}

// ─── Order status distribution bar ───────────────────────────────────────────
type DistBar = { label: string; count: number; color: string; status: string };

function DistributionBar({ bars, total }: { bars: DistBar[]; total: number }) {
  if (total === 0) return <p className="text-xs text-muted-foreground">No orders yet.</p>;
  return (
    <div className="space-y-2">
      <div className="flex h-3 w-full overflow-hidden rounded-full">
        {bars.map(({ label, count, color }) =>
          count > 0 ? (
            <div
              key={label}
              className={`${color} transition-all`}
              style={{ width: `${(count / total) * 100}%` }}
              title={`${label}: ${count}`}
            />
          ) : null,
        )}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        {bars.map(({ label, count, color, status }) => (
          <Link
            key={label}
            to={`/orders?status=${status}`}
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            <span className={`h-2.5 w-2.5 rounded-full ${color}`} />
            {label} <span className="font-medium text-foreground">{count}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export function DashboardPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminFetch<AdminStats>('/api/admin/stats')
      .then((s) => { setStats(s); setLoading(false); })
      .catch((e) => { setError(e instanceof Error ? e.message : 'Failed to load stats'); setLoading(false); });
  }, []);

  const distributionBars: DistBar[] = [
    { label: 'Pending', count: stats?.pendingOrders ?? 0, color: 'bg-yellow-400', status: 'PENDING' },
    { label: 'Confirmed', count: stats?.confirmedOrders ?? 0, color: 'bg-blue-400', status: 'CONFIRMED' },
    { label: 'In Progress', count: stats?.inProgressOrders ?? 0, color: 'bg-orange-400', status: 'IN_PROGRESS' },
    { label: 'Completed', count: stats?.completedOrders ?? 0, color: 'bg-green-400', status: 'COMPLETED' },
    { label: 'Cancelled', count: stats?.cancelledOrders ?? 0, color: 'bg-red-300', status: 'CANCELLED' },
  ];

  return (
    <div className="p-4 sm:p-6 space-y-5 sm:space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-display text-xl sm:text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Overview of your catering operations</p>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      {/* KPI row — each card links to a relevant detail page */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <KpiCard
          title="Total Orders"
          value={loading ? null : stats?.totalOrders ?? 0}
          icon={<ClipboardList className="size-4" />}
          to="/orders"
        />
        <KpiCard
          title="Upcoming Events"
          value={loading ? null : stats?.upcomingOrders ?? 0}
          icon={<CalendarClock className="size-4" />}
          accent="text-blue-600"
          sub="Active bookings ahead"
          to="/orders?upcoming=true"
        />
        <KpiCard
          title="Completed"
          value={loading ? null : stats?.completedOrders ?? 0}
          icon={<CheckCircle2 className="size-4" />}
          accent="text-green-600"
          to="/orders?status=COMPLETED"
        />
        <KpiCard
          title="Analytics"
          value={loading ? null : 'View →'}
          icon={<TrendingUp className="size-4" />}
          accent="text-primary"
          sub="Revenue, trends, reports"
          to="/analytics"
        />
      </div>

      <div className="grid gap-4 sm:gap-5 lg:grid-cols-[1fr_auto]">
        {/* Order status distribution */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">Order Status Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                <Skeleton className="h-3 w-full rounded-full" />
                <Skeleton className="h-4 w-3/4" />
              </div>
            ) : (
              <DistributionBar bars={distributionBars} total={stats?.totalOrders ?? 0} />
            )}
          </CardContent>
        </Card>

        {/* Quick stat tiles */}
        <div className="grid grid-cols-2 gap-3 lg:flex lg:flex-col lg:w-48">
          <Link to="/menu" className="group block">
            <Card className="flex-1 transition-shadow hover:shadow-md cursor-pointer">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                    <UtensilsCrossed className="size-4" />
                  </span>
                  <div>
                    {loading ? <Skeleton className="h-6 w-10" /> : (
                      <p className="text-xl font-bold">{stats?.menuItemCount ?? 0}</p>
                    )}
                    <p className="text-xs text-muted-foreground">Menu items</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
          <Link to="/orders?status=PENDING" className="group block">
            <Card className="flex-1 transition-shadow hover:shadow-md cursor-pointer">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-yellow-50 text-yellow-600">
                    <CalendarCheck className="size-4" />
                  </span>
                  <div>
                    {loading ? <Skeleton className="h-6 w-10" /> : (
                      <p className="text-xl font-bold">{stats?.pendingOrders ?? 0}</p>
                    )}
                    <p className="text-xs text-muted-foreground">Pending review</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        </div>
      </div>

      {/* Recent orders */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Recent Orders</h2>
          <Link to="/orders" className="text-xs font-medium text-primary hover:underline">
            View all →
          </Link>
        </div>
        {loading ? (
          <div className="space-y-2">
            {[0, 1, 2].map((i) => <Skeleton key={i} className="h-16 w-full rounded-xl" />)}
          </div>
        ) : (stats?.recentOrders ?? []).length === 0 ? (
          <div className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-border py-10 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> No orders yet.
          </div>
        ) : (
          <div className="space-y-2">
            {(stats?.recentOrders ?? []).map((order) => (
              <RecentOrderRow key={order.id} order={order} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
