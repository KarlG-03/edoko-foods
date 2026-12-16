import { describe, expect, it } from 'vitest';
import { countdown, filterOrders, formatPrice, formatTime, groupOf, todayIso } from './orders';
import type { Order } from './types';

const TODAY = '2026-12-17';

function makeOrder(id: string, day: string, overrides: Partial<Order> = {}): Order {
  return {
    id,
    customerName: id,
    customerEmail: null,
    customerPhone: null,
    eventDate: `${day}T00:00:00.000Z`,
    eventTime: null,
    eventLocation: null,
    guestCount: null,
    specialRequests: null,
    notes: null,
    status: 'CONFIRMED',
    totalAmount: 0,
    items: [],
    ...overrides,
  };
}

describe('groupOf', () => {
  it('keeps an event happening today in upcoming', () => {
    expect(groupOf(makeOrder('a', TODAY), TODAY)).toBe('upcoming');
  });

  it('moves finished and elapsed events to past', () => {
    expect(groupOf(makeOrder('a', '2026-12-16'), TODAY)).toBe('past');
    expect(groupOf(makeOrder('a', '2026-12-20', { status: 'COMPLETED' }), TODAY)).toBe('past');
  });

  it('keeps cancelled orders apart whatever their date', () => {
    expect(groupOf(makeOrder('a', '2026-12-20', { status: 'CANCELLED' }), TODAY)).toBe('cancelled');
  });
});

describe('filterOrders', () => {
  const orders = [
    makeOrder('late', '2026-12-30'),
    makeOrder('soon-pm', '2026-12-18', { eventTime: '18:00' }),
    makeOrder('soon-am', '2026-12-18', { eventTime: '09:00' }),
    makeOrder('old', '2026-11-01'),
    makeOrder('older', '2026-10-01'),
  ];
  const ids = (list: Order[]) => list.map((o) => o.id);

  it('lists upcoming orders soonest first', () => {
    expect(ids(filterOrders(orders, 'upcoming', TODAY))).toEqual(['soon-am', 'soon-pm', 'late']);
  });

  it('lists past orders most recent first', () => {
    expect(ids(filterOrders(orders, 'past', TODAY))).toEqual(['old', 'older']);
  });

  it('lists every order under all', () => {
    expect(filterOrders(orders, 'all', TODAY)).toHaveLength(orders.length);
  });
});

describe('formatting', () => {
  it('counts down in words', () => {
    expect(countdown(makeOrder('a', TODAY), TODAY)).toBe('Today');
    expect(countdown(makeOrder('a', '2026-12-18'), TODAY)).toBe('Tomorrow');
    expect(countdown(makeOrder('a', '2026-12-22'), TODAY)).toBe('In 5 days');
    expect(countdown(makeOrder('a', '2026-12-16'), TODAY)).toBeNull();
  });

  it('shows 12-hour times', () => {
    expect(formatTime('00:05')).toBe('12:05 AM');
    expect(formatTime('12:00')).toBe('12:00 PM');
    expect(formatTime('18:30')).toBe('6:30 PM');
  });

  it('never shows an unpriced order as free', () => {
    expect(formatPrice(0)).toBe('No price yet');
    expect(formatPrice(12500)).toBe('₱12,500');
  });

  it('uses the local calendar day for today', () => {
    expect(todayIso(new Date(2026, 0, 5, 0, 30))).toBe('2026-01-05');
  });
});
