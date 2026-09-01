import { useEffect, useState } from 'react';
import {
  Award,
  CalendarClock,
  PhilippinePeso,
  ShoppingBag,
  TrendingUp,
  Users,
} from 'lucide-react';
import { adminFetch } from '@/lib/api';
import { peso } from '@/lib/format';
import type { AnalyticsData } from '@/lib/types';
import { SectionHeader, StatCard } from '@/components/analytics/StatCard';
import { TrendChartsSection } from '@/components/analytics/TrendCharts';
import { MenuPerformanceSection } from '@/components/analytics/MenuPerformance';
import { UpcomingEventsSection } from '@/components/analytics/UpcomingEvents';

export function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  // Captured when data arrives; passed down so renders stay pure.
  const [loadedAt, setLoadedAt] = useState(0);

  useEffect(() => {
    adminFetch<AnalyticsData>('/api/admin/analytics')
      .then((d) => {
        setData(d);
        setLoadedAt(Date.now());
        setLoading(false);
      })
      .catch((e) => {
        setError(e instanceof Error ? e.message : 'Failed to load analytics');
        setLoading(false);
      });
  }, []);

  return (
    <div className="p-4 sm:p-6 space-y-8">
      <div>
        <h1 className="font-display text-xl sm:text-2xl font-semibold tracking-tight">Analytics & Reports</h1>
        <p className="text-sm text-muted-foreground">Business performance overview for Edoko Foods</p>
      </div>

      {error && <p className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>}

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

      <TrendChartsSection loading={loading} trend={data?.monthlyTrend ?? []} />
      <MenuPerformanceSection loading={loading} items={data?.topMenuItems ?? []} />
      <UpcomingEventsSection loading={loading} events={data?.upcomingEvents ?? []} now={loadedAt} />
    </div>
  );
}
