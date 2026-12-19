import { addDays, eventDay, filterOrders } from '@/lib/orders';
import type { Order } from '@/lib/types';

/** The dashboard looks ahead this many days, today included. */
export const LOOKAHEAD_DAYS = 7;

export type AttentionReason = 'unconfirmed' | 'unpriced';

export type AttentionItem = { order: Order; reasons: AttentionReason[] };

export type DashboardSummary = {
  eventsAhead: number;
  guestsAhead: number;
  toConfirm: number;
  /** Agreed value of this month's events that are not cancelled. */
  bookedThisMonth: number;
};

/** Upcoming events from today through the lookahead window, soonest first. */
export function eventsAhead(orders: Order[], today: string): Order[] {
  const end = addDays(today, LOOKAHEAD_DAYS);
  return filterOrders(orders, 'upcoming', today).filter((o) => eventDay(o) < end);
}

function reasonsFor(order: Order): AttentionReason[] {
  const reasons: AttentionReason[] = [];
  if (order.status === 'PENDING') reasons.push('unconfirmed');
  if (order.totalAmount <= 0) reasons.push('unpriced');
  return reasons;
}

/** Upcoming orders the admin still has to confirm or put a price on, soonest first. */
export function needsAttention(orders: Order[], today: string): AttentionItem[] {
  return filterOrders(orders, 'upcoming', today)
    .map((order) => ({ order, reasons: reasonsFor(order) }))
    .filter((item) => item.reasons.length > 0);
}

function bookedInMonth(orders: Order[], today: string): number {
  const month = today.slice(0, 7);
  return orders
    .filter((o) => o.status !== 'CANCELLED' && eventDay(o).startsWith(month))
    .reduce((sum, o) => sum + o.totalAmount, 0);
}

export function summarize(orders: Order[], today: string): DashboardSummary {
  const ahead = eventsAhead(orders, today);
  return {
    eventsAhead: ahead.length,
    guestsAhead: ahead.reduce((sum, o) => sum + (o.guestCount ?? 0), 0),
    toConfirm: filterOrders(orders, 'upcoming', today).filter((o) => o.status === 'PENDING').length,
    bookedThisMonth: bookedInMonth(orders, today),
  };
}
