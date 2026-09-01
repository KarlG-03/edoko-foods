import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Award,
  CalendarClock,
  PhilippinePeso,
  ShoppingBag,
  TrendingUp,
  Users,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, Skeleton } from '@repo/ui';
import { adminFetch } from '@/lib/api';
import type { AnalyticsData, OrderStatus, UpcomingEvent } from '@/lib/types';

// ─── Helpers ─────────────────────────────────────────────────────────────────
function peso(n: number) {
  return `₱${Math.round(n).toLocaleString()}`;
}

const STATUS_COLORS: Record<OrderStatus, string> = {
  PENDING: '#facc15',
  CONFIRMED: '#60a5fa',
  IN_PROGRESS: '#fb923c',
  COMPLETED: '#4ade80',
  CANCELLED: '#f87171',
};

const CATEGORY_COLORS: Record<string, string> = {
  APPETIZER: '#f97316',
  MAIN: '#dc2626',
  DESSERT: '#ec4899',
  BEVERAGE: '#06b6d4',
  PACKAGE: '#8b5cf6',
};

// ─── Stat card ────────────────────────────────────────────────────────────────
function StatCard({
  title,
  value,
  sub,
  icon,
  accent = '',
  loading,
}: {
  title: string;
  value: string;
  sub?: string;
  icon: React.ReactNode;
  accent?: string;
  loading: boolean;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <div className="text-muted-foreground">{icon}</div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-7 w-28" />
        ) : (
          <>
            <p className={`text-2xl font-bold tabular-nums ${accent}`}>{value}</p>
            {sub && <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>}
          </>
        )}
      </CardContent>
    </Card>
  );
}

// ─── Custom tooltip (revenue chart) ──────────────────────────────────────────
function RevenueTooltip({ active, payload, label }: { active?: boolean; payload?: { value: number }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-lg">
      <p className="font-semibold">{label}</p>
      <p className="text-primary">{peso(payload[0].value)}</p>
    </div>
  );
}

function OrdersTooltip({ active, payload, label }: { active?: boolean; payload?: { value: number }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-lg">
      <p className="font-semibold">{label}</p>
      <p className="text-foreground">{payload[0].value} order{payload[0].value !== 1 ? 's' : ''}</p>
    </div>
  );
}

// ─── Upcoming event row ───────────────────────────────────────────────────────
function EventRow({ event }: { event: UpcomingEvent }) {
  const date = new Date(event.eventDate);
  const daysUntil = Math.ceil((date.getTime() - Date.now()) / 86_400_000);

  return (
    <div className="flex items-start gap-3 rounded-xl border border-border bg-card p-3 sm:items-center sm:gap-4 sm:p-4">
      <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-primary/10 text-primary">
        <p className="text-xs font-bold leading-none">{date.toLocaleString('en-PH', { month: 'short' }).toUpperCase()}</p>
        <p className="text-lg font-extrabold leading-tight">{date.getDate()}</p>
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-semibold">{event.customerName}</p>
          <span
            className="inline-flex rounded-full px-2 py-0.5 text-xs font-medium"
            style={{ backgroundColor: STATUS_COLORS[event.status] + '22', color: STATUS_COLORS[event.status] }}
          >
            {event.status.replace('_', ' ')}
          </span>
        </div>
        <p className="mt-0.5 text-xs text-muted-foreground line-clamp-1">
          {event.eventTime} · {event.eventLocation} · {event.guestCount} guests
        </p>
      </div>
      <div className="shrink-0 text-right">
        <p className="text-sm font-semibold tabular-nums">{peso(event.totalAmount)}</p>
        <p className="text-xs text-muted-foreground">{daysUntil === 0 ? 'Today' : `in ${daysUntil}d`}</p>
      </div>
    </div>
  );
}

// ─── Section header ───────────────────────────────────────────────────────────
function SectionHeader({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="mb-4">
      <h2 className="text-base font-semibold tracking-tight">{title}</h2>
      {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    adminFetch<AnalyticsData>('/api/admin/analytics')
      .then((d) => { setData(d); setLoading(false); })
      .catch((e) => { setError(e instanceof Error ? e.message : 'Failed to load analytics'); setLoading(false); });
  }, []);

  const revenueChartData = (data?.monthlyTrend ?? []).map((m) => ({
    name: m.month,
    revenue: m.revenue,
  }));

  const ordersChartData = (data?.monthlyTrend ?? []).map((m) => ({
    name: m.month,
    orders: m.orders,
  }));

  // Aggregate top items by category for pie
  const categoryRevMap: Record<string, number> = {};
  for (const item of data?.topMenuItems ?? []) {
    categoryRevMap[item.category] = (categoryRevMap[item.category] ?? 0) + item.totalRevenue;
  }
  const categoryPieData = Object.entries(categoryRevMap).map(([name, value]) => ({ name, value }));

  return (
    <div className="p-4 sm:p-6 space-y-8">
      {/* Header */}
      <div>
        <h1 className="font-display text-xl sm:text-2xl font-semibold tracking-tight">Analytics & Reports</h1>
        <p className="text-sm text-muted-foreground">Business performance overview for Edoko Foods</p>
      </div>

      {error && <p className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>}

      {/* All-time KPIs */}
      <section>
        <SectionHeader title="All-Time Summary" />
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
          <StatCard
            title="Total Revenue"
            value={data ? peso(data.allTime.totalRevenue) : '—'}
            sub="From completed orders"
            icon={<PhilippinePeso className="size-4" />}
            accent="text-primary"
            loading={loading}
          />
          <StatCard
            title="Avg. Order Value"
            value={data ? peso(data.allTime.avgOrderValue) : '—'}
            sub="Per completed order"
            icon={<TrendingUp className="size-4" />}
            accent="text-blue-600"
            loading={loading}
          />
          <StatCard
            title="Total Guests Served"
            value={data ? data.allTime.totalGuests.toLocaleString() : '—'}
            sub="Across completed events"
            icon={<Users className="size-4" />}
            loading={loading}
          />
          <StatCard
            title="Total Orders"
            value={data ? data.allTime.totalOrders.toLocaleString() : '—'}
            icon={<ShoppingBag className="size-4" />}
            loading={loading}
          />
          <StatCard
            title="Best Month"
            value={data?.allTime.bestMonth ?? '—'}
            sub={data ? peso(data.allTime.bestMonthRevenue) : ''}
            icon={<Award className="size-4" />}
            accent="text-amber-600"
            loading={loading}
          />
          <StatCard
            title="Upcoming Events"
            value={data ? data.upcomingEvents.length.toLocaleString() : '—'}
            sub="Active bookings ahead"
            icon={<CalendarClock className="size-4" />}
            accent="text-green-600"
            loading={loading}
          />
        </div>
      </section>

      {/* Revenue & Orders Charts */}
      <section>
        <SectionHeader title="6-Month Trend" sub="Monthly revenue from completed orders and total order volume" />
        <div className="grid gap-4 lg:grid-cols-2">
          {/* Revenue bar chart */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold text-muted-foreground">Revenue (₱)</CardTitle>
            </CardHeader>
            <CardContent className="pr-2">
              {loading ? (
                <Skeleton className="h-48 w-full rounded-xl" />
              ) : (
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={revenueChartData} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis
                      tickFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}
                      tick={{ fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      width={36}
                    />
                    <Tooltip content={<RevenueTooltip />} cursor={{ fill: 'hsl(var(--muted))' }} />
                    <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* Orders line chart */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold text-muted-foreground">Order Volume</CardTitle>
            </CardHeader>
            <CardContent className="pr-2">
              {loading ? (
                <Skeleton className="h-48 w-full rounded-xl" />
              ) : (
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={ordersChartData} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} width={24} />
                    <Tooltip content={<OrdersTooltip />} cursor={{ stroke: 'hsl(var(--primary))', strokeWidth: 1 }} />
                    <Line
                      type="monotone"
                      dataKey="orders"
                      stroke="hsl(var(--primary))"
                      strokeWidth={2.5}
                      dot={{ fill: 'hsl(var(--primary))', r: 4, strokeWidth: 0 }}
                      activeDot={{ r: 6, strokeWidth: 0 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Top items + Category pie */}
      <section>
        <SectionHeader title="Menu Performance" sub="Most ordered items and revenue by category" />
        <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
          {/* Top items table */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold text-muted-foreground">Top Menu Items</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {loading ? (
                <div className="space-y-2 p-4">
                  {[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-10 w-full" />)}
                </div>
              ) : (data?.topMenuItems ?? []).length === 0 ? (
                <p className="px-4 py-6 text-sm text-muted-foreground">No order data yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[400px] text-sm">
                    <thead>
                      <tr className="border-b bg-muted/40">
                        <th className="px-4 py-2.5 text-left text-xs font-medium text-muted-foreground">#</th>
                        <th className="px-4 py-2.5 text-left text-xs font-medium text-muted-foreground">Item</th>
                        <th className="px-4 py-2.5 text-center text-xs font-medium text-muted-foreground">Qty</th>
                        <th className="px-4 py-2.5 text-right text-xs font-medium text-muted-foreground">Revenue</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(data?.topMenuItems ?? []).map((item, idx) => (
                        <tr key={item.name} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                          <td className="px-4 py-3 text-xs text-muted-foreground tabular-nums">{idx + 1}</td>
                          <td className="px-4 py-3">
                            <p className="font-medium leading-tight">{item.name}</p>
                            <span
                              className="inline-flex mt-0.5 rounded px-1.5 py-px text-[10px] font-medium"
                              style={{ backgroundColor: CATEGORY_COLORS[item.category] + '22', color: CATEGORY_COLORS[item.category] }}
                            >
                              {item.category}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-center tabular-nums font-semibold">{item.orderCount}</td>
                          <td className="px-4 py-3 text-right tabular-nums font-semibold">{peso(item.totalRevenue)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Category breakdown pie */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold text-muted-foreground">Revenue by Category</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-48 w-full rounded-xl" />
              ) : categoryPieData.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">No data.</p>
              ) : (
                <>
                  <ResponsiveContainer width="100%" height={180}>
                    <PieChart>
                      <Pie data={categoryPieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value">
                        {categoryPieData.map((entry) => (
                          <Cell key={entry.name} fill={CATEGORY_COLORS[entry.name] ?? '#94a3b8'} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(v) => [v != null ? peso(Number(v)) : '—', 'Revenue']}
                        contentStyle={{ fontSize: 11, borderRadius: 8, border: '1px solid hsl(var(--border))' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="mt-2 flex flex-col gap-1">
                    {categoryPieData.map((entry) => (
                      <div key={entry.name} className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: CATEGORY_COLORS[entry.name] }} />
                          <span className="text-muted-foreground">{entry.name}</span>
                        </div>
                        <span className="font-medium tabular-nums">{peso(entry.value)}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Upcoming events */}
      <section>
        <SectionHeader
          title="Upcoming Events"
          sub={`${data?.upcomingEvents.length ?? 0} active bookings ahead`}
        />
        {loading ? (
          <div className="space-y-2">
            {[0, 1, 2].map((i) => <Skeleton key={i} className="h-16 w-full rounded-xl" />)}
          </div>
        ) : (data?.upcomingEvents ?? []).length === 0 ? (
          <div className="rounded-xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
            No upcoming events booked.
          </div>
        ) : (
          <div className="space-y-2">
            {(data?.upcomingEvents ?? []).map((event) => (
              <EventRow key={event.id} event={event} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
