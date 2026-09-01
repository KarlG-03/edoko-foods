import { Skeleton } from '@repo/ui';
import { peso } from '@/lib/format';
import type { UpcomingEvent } from '@/lib/types';
import { STATUS_COLORS, tint } from './chart-theme';
import { SectionHeader } from './StatCard';

// `now` is the timestamp captured when the data loaded, so rendering stays pure.
function EventRow({ event, now }: { event: UpcomingEvent; now: number }) {
  const date = new Date(event.eventDate);
  const daysUntil = Math.ceil((date.getTime() - now) / 86_400_000);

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
            style={{ backgroundColor: tint(STATUS_COLORS[event.status]), color: STATUS_COLORS[event.status] }}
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
        <p className="text-xs text-muted-foreground">{daysUntil <= 0 ? 'Today' : `in ${daysUntil}d`}</p>
      </div>
    </div>
  );
}

interface UpcomingEventsSectionProps {
  loading: boolean;
  events: UpcomingEvent[];
  now: number;
}

export function UpcomingEventsSection({ loading, events, now }: UpcomingEventsSectionProps) {
  return (
    <section>
      <SectionHeader title="Upcoming Events" sub={`${events.length} active bookings ahead`} />
      {loading ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-16 w-full rounded-xl" />)}
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
          No upcoming events booked.
        </div>
      ) : (
        <div className="space-y-2">
          {events.map((event) => (
            <EventRow key={event.id} event={event} now={now} />
          ))}
        </div>
      )}
    </section>
  );
}
