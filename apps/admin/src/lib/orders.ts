import type { Order, OrderStatus } from '@/lib/types';

export const ORDER_STATUSES: { value: OrderStatus; label: string }[] = [
  { value: 'PENDING', label: 'Pending' },
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'IN_PROGRESS', label: 'In progress' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

export type OrderGroup = 'upcoming' | 'past' | 'cancelled';
export type OrderFilter = OrderGroup | 'all';

const DAY_MS = 86_400_000;

/** Today in the admin's own timezone, as YYYY-MM-DD. */
export function todayIso(now: Date = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

/** Event dates are stored as UTC midnight, so the calendar day is the prefix. */
export function eventDay(order: Pick<Order, 'eventDate'>): string {
  return order.eventDate.slice(0, 10);
}

/** The calendar day `days` after a YYYY-MM-DD day, counted in UTC so DST never shifts it. */
export function addDays(day: string, days: number): string {
  return new Date(Date.parse(day) + days * DAY_MS).toISOString().slice(0, 10);
}

export function groupOf(
  order: Pick<Order, 'eventDate' | 'status'>,
  today: string = todayIso(),
): OrderGroup {
  if (order.status === 'CANCELLED') return 'cancelled';
  if (order.status === 'COMPLETED' || eventDay(order) < today) return 'past';
  return 'upcoming';
}

/** Soonest first for upcoming orders, most recent first everywhere else. */
export function filterOrders(
  orders: Order[],
  filter: OrderFilter,
  today: string = todayIso(),
): Order[] {
  const direction = filter === 'upcoming' ? 1 : -1;
  const sortKey = (o: Order) => `${eventDay(o)} ${o.eventTime ?? ''}`;
  return orders
    .filter((o) => filter === 'all' || groupOf(o, today) === filter)
    .sort((a, b) => direction * sortKey(a).localeCompare(sortKey(b)));
}

/** "Today", "Tomorrow" or "In 5 days"; null once the day has passed. */
export function countdown(
  order: Pick<Order, 'eventDate'>,
  today: string = todayIso(),
): string | null {
  const days = Math.round((Date.parse(eventDay(order)) - Date.parse(today)) / DAY_MS);
  if (days < 0) return null;
  if (days === 0) return 'Today';
  return days === 1 ? 'Tomorrow' : `In ${days} days`;
}

export function formatEventDate(iso: string, options: Intl.DateTimeFormatOptions): string {
  return new Date(iso).toLocaleDateString('en-PH', { ...options, timeZone: 'UTC' });
}

/** Turns a stored "18:30" into "6:30 PM". */
export function formatTime(time: string): string {
  const [hours, minutes] = time.split(':').map(Number);
  return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${hours < 12 ? 'AM' : 'PM'}`;
}

export function formatPeso(amount: number): string {
  return `₱${amount.toLocaleString('en-PH', { maximumFractionDigits: 2 })}`;
}

export function formatPrice(amount: number): string {
  return amount > 0 ? formatPeso(amount) : 'No price yet';
}
