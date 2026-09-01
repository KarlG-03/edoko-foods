import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, Skeleton } from '@repo/ui';
import { peso } from '@/lib/format';
import type { TopMenuItem } from '@/lib/types';
import { CATEGORY_COLORS, FALLBACK_CHART_COLOR, tint } from './chart-theme';
import { SectionHeader } from './StatCard';

function TopItemsTable({ loading, items }: { loading: boolean; items: TopMenuItem[] }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold text-muted-foreground">Top Menu Items</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {loading ? (
          <div className="space-y-2 p-4">
            {[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-10 w-full" />)}
          </div>
        ) : items.length === 0 ? (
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
                {items.map((item, idx) => (
                  <tr key={item.name} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 text-xs text-muted-foreground tabular-nums">{idx + 1}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium leading-tight">{item.name}</p>
                      <span
                        className="inline-flex mt-0.5 rounded px-1.5 py-px text-[10px] font-medium"
                        style={{
                          backgroundColor: tint(CATEGORY_COLORS[item.category] ?? FALLBACK_CHART_COLOR),
                          color: CATEGORY_COLORS[item.category] ?? FALLBACK_CHART_COLOR,
                        }}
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
  );
}

function CategoryPie({ loading, items }: { loading: boolean; items: TopMenuItem[] }) {
  const revenueByCategory: Record<string, number> = {};
  for (const item of items) {
    revenueByCategory[item.category] = (revenueByCategory[item.category] ?? 0) + item.totalRevenue;
  }
  const pieData = Object.entries(revenueByCategory).map(([name, value]) => ({ name, value }));

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold text-muted-foreground">Revenue by Category</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-48 w-full rounded-xl" />
        ) : pieData.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">No data.</p>
        ) : (
          <>
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value">
                  {pieData.map((entry) => (
                    <Cell key={entry.name} fill={CATEGORY_COLORS[entry.name] ?? FALLBACK_CHART_COLOR} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(v) => [v != null ? peso(Number(v)) : '—', 'Revenue']}
                  contentStyle={{ fontSize: 11, borderRadius: 8, border: '1px solid var(--border)' }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="mt-2 flex flex-col gap-1">
              {pieData.map((entry) => (
                <div key={entry.name} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: CATEGORY_COLORS[entry.name] ?? FALLBACK_CHART_COLOR }}
                    />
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
  );
}

export function MenuPerformanceSection({ loading, items }: { loading: boolean; items: TopMenuItem[] }) {
  return (
    <section>
      <SectionHeader title="Menu Performance" sub="Most ordered items and revenue by category" />
      <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
        <TopItemsTable loading={loading} items={items} />
        <CategoryPie loading={loading} items={items} />
      </div>
    </section>
  );
}
