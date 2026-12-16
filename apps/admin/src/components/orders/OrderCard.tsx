import { StickyNote } from 'lucide-react';
import { countdown, formatEventDate, formatPrice, formatTime, groupOf } from '@/lib/orders';
import type { Order } from '@/lib/types';
import { StatusBadge } from './StatusBadge';

function summaryOf(order: Order): string {
  const parts = [
    order.eventTime && formatTime(order.eventTime),
    order.eventLocation,
    order.guestCount && `${order.guestCount} guests`,
  ];
  return parts.filter(Boolean).join(' · ') || 'No event details yet';
}

function DateBlock({ iso }: { iso: string }) {
  return (
    <div className="w-14 shrink-0 rounded-lg bg-secondary py-2 text-center text-secondary-foreground">
      <p className="text-xs font-medium uppercase">{formatEventDate(iso, { month: 'short' })}</p>
      <p className="text-xl leading-tight font-semibold">{formatEventDate(iso, { day: 'numeric' })}</p>
      <p className="text-xs text-muted-foreground">{formatEventDate(iso, { weekday: 'short' })}</p>
    </div>
  );
}

export function OrderCard({ order, onOpen }: { order: Order; onOpen: () => void }) {
  const when = groupOf(order) === 'upcoming' ? countdown(order) : null;

  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full items-start gap-4 rounded-xl border border-border bg-card p-3 text-left transition-shadow outline-none hover:shadow-card focus-visible:ring-3 focus-visible:ring-ring/50 sm:p-4"
    >
      <DateBlock iso={order.eventDate} />
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className="text-base font-semibold break-words">{order.customerName}</p>
          <StatusBadge status={order.status} />
        </div>
        <p className="text-sm text-muted-foreground">{summaryOf(order)}</p>
        {order.notes && (
          <p className="flex gap-1.5 text-sm">
            <StickyNote className="mt-0.5 size-4 shrink-0 text-primary" aria-label="Note" />
            <span className="line-clamp-2 min-w-0 break-words">{order.notes}</span>
          </p>
        )}
        <p className="flex flex-wrap gap-x-2 text-sm font-medium">
          <span>{formatPrice(order.totalAmount)}</span>
          {when && <span className="text-primary">{when}</span>}
        </p>
      </div>
    </button>
  );
}
