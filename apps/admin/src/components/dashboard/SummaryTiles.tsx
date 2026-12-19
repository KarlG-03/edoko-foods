import type { LucideIcon } from 'lucide-react';
import { CalendarDays, ClipboardCheck, Users, Wallet } from 'lucide-react';
import { LOOKAHEAD_DAYS, type DashboardSummary } from '@/lib/dashboard';
import { formatEventDate, formatPeso } from '@/lib/orders';

type Tile = { label: string; value: string; hint: string; icon: LucideIcon };

function tilesOf(summary: DashboardSummary, today: string): Tile[] {
  const window = `Next ${LOOKAHEAD_DAYS} days`;
  return [
    { label: 'Events', value: String(summary.eventsAhead), hint: window, icon: CalendarDays },
    { label: 'Guests', value: summary.guestsAhead.toLocaleString('en-PH'), hint: window, icon: Users },
    { label: 'To confirm', value: String(summary.toConfirm), hint: 'Upcoming orders', icon: ClipboardCheck },
    {
      label: 'Booked',
      value: formatPeso(summary.bookedThisMonth),
      hint: `${formatEventDate(today, { month: 'long' })} events`,
      icon: Wallet,
    },
  ];
}

export function SummaryTiles({ summary, today }: { summary: DashboardSummary; today: string }) {
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {tilesOf(summary, today).map(({ label, value, hint, icon: Icon }) => (
        <div key={label} className="rounded-xl border border-border bg-card p-3 sm:p-4">
          <dt className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Icon className="size-4 shrink-0 text-primary" aria-hidden="true" />
            {label}
          </dt>
          <dd className="mt-1 truncate text-2xl font-semibold tabular-nums">{value}</dd>
          <dd className="text-xs text-muted-foreground">{hint}</dd>
        </div>
      ))}
    </dl>
  );
}
