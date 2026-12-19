import { describe, expect, it } from 'vitest';
import { eventsAhead, needsAttention, summarize } from './dashboard';
import { addDays } from './orders';
import { makeOrder } from './test-fixtures';
import type { Order } from './types';

const TODAY = '2026-12-17';
const ids = (list: Order[]) => list.map((o) => o.id);

describe('addDays', () => {
  it('crosses month and year ends', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(addDays('2026-02-28', 1)).toBe('2026-03-01');
  });
});

describe('eventsAhead', () => {
  it('keeps today through six days ahead, soonest first', () => {
    const orders = [
      makeOrder('too-far', '2026-12-24'),
      makeOrder('last-day', '2026-12-23'),
      makeOrder('today', TODAY),
      makeOrder('yesterday', '2026-12-16'),
    ];
    expect(ids(eventsAhead(orders, TODAY))).toEqual(['today', 'last-day']);
  });

  it('leaves out cancelled and completed events', () => {
    const orders = [
      makeOrder('cancelled', '2026-12-18', { status: 'CANCELLED' }),
      makeOrder('done', TODAY, { status: 'COMPLETED' }),
    ];
    expect(eventsAhead(orders, TODAY)).toEqual([]);
  });
});

describe('needsAttention', () => {
  it('flags upcoming orders that are unconfirmed or unpriced', () => {
    const orders = [
      makeOrder('both', '2026-12-20', { status: 'PENDING' }),
      makeOrder('unpriced', '2026-12-19'),
      makeOrder('fine', '2026-12-18', { totalAmount: 5000 }),
      makeOrder('past', '2026-12-01', { status: 'PENDING' }),
    ];
    expect(needsAttention(orders, TODAY)).toEqual([
      { order: orders[1], reasons: ['unpriced'] },
      { order: orders[0], reasons: ['unconfirmed', 'unpriced'] },
    ]);
  });
});

describe('summarize', () => {
  it('counts the week ahead and the value booked this month', () => {
    const orders = [
      makeOrder('soon', '2026-12-18', { guestCount: 50, totalAmount: 10000, status: 'PENDING' }),
      makeOrder('no-guests', '2026-12-19', { totalAmount: 2500 }),
      makeOrder('early-month', '2026-12-02', { totalAmount: 4000, status: 'COMPLETED' }),
      makeOrder('cancelled', '2026-12-20', { totalAmount: 9999, status: 'CANCELLED' }),
      makeOrder('next-month', '2027-01-05', { totalAmount: 7000, status: 'PENDING' }),
    ];
    expect(summarize(orders, TODAY)).toEqual({
      eventsAhead: 2,
      guestsAhead: 50,
      toConfirm: 2,
      bookedThisMonth: 16500,
    });
  });
});
