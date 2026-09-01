import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, Skeleton } from '@repo/ui';
import { peso } from '@/lib/format';
import type { MonthlyTrend } from '@/lib/types';
import { SectionHeader } from './StatCard';

type TooltipProps = { active?: boolean; payload?: { value: number }[]; label?: string };

function RevenueTooltip({ active, payload, label }: TooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-lg">
      <p className="font-semibold">{label}</p>
      <p className="text-primary">{peso(payload[0].value)}</p>
    </div>
  );
}

function OrdersTooltip({ active, payload, label }: TooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-lg">
      <p className="font-semibold">{label}</p>
      <p className="text-foreground">{payload[0].value} order{payload[0].value !== 1 ? 's' : ''}</p>
    </div>
  );
}

export function TrendChartsSection({ loading, trend }: { loading: boolean; trend: MonthlyTrend[] }) {
  const revenueData = trend.map((m) => ({ name: m.month, revenue: m.revenue }));
  const ordersData = trend.map((m) => ({ name: m.month, orders: m.orders }));

  return (
    <section>
      <SectionHeader title="6-Month Trend" sub="Monthly revenue from completed orders and total order volume" />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-muted-foreground">Revenue (₱)</CardTitle>
          </CardHeader>
          <CardContent className="pr-2">
            {loading ? (
              <Skeleton className="h-48 w-full rounded-xl" />
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={revenueData} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis
                    tickFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}
                    tick={{ fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={36}
                  />
                  <Tooltip content={<RevenueTooltip />} cursor={{ fill: 'var(--muted)' }} />
                  <Bar dataKey="revenue" fill="var(--primary)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-muted-foreground">Order Volume</CardTitle>
          </CardHeader>
          <CardContent className="pr-2">
            {loading ? (
              <Skeleton className="h-48 w-full rounded-xl" />
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={ordersData} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} width={24} />
                  <Tooltip content={<OrdersTooltip />} cursor={{ stroke: 'var(--primary)', strokeWidth: 1 }} />
                  <Line
                    type="monotone"
                    dataKey="orders"
                    stroke="var(--primary)"
                    strokeWidth={2.5}
                    dot={{ fill: 'var(--primary)', r: 4, strokeWidth: 0 }}
                    activeDot={{ r: 6, strokeWidth: 0 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
