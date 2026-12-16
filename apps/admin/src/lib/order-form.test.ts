import { describe, expect, it } from 'vitest';
import { toFormValues, toMenuLines, toOrderInput } from './order-form';
import type { Order } from './types';

const ORDER: Order = {
  id: 'order-1',
  customerName: 'Maria',
  customerEmail: null,
  customerPhone: null,
  eventDate: '2026-12-30T00:00:00.000Z',
  eventTime: '11:00',
  eventLocation: null,
  guestCount: 100,
  specialRequests: null,
  notes: null,
  status: 'CONFIRMED',
  totalAmount: 900,
  items: [
    {
      id: 'line-1',
      menuItem: { id: 'menu-1', name: 'Pancit', price: 500 },
      quantity: 2,
      unitPrice: 450,
      subtotal: 900,
    },
  ],
};

describe('order form', () => {
  it('leaves the price blank when it is just the menu total', () => {
    expect(toFormValues(ORDER).totalAmount).toBe('');
  });

  it('keeps a price that was agreed by hand', () => {
    expect(toFormValues({ ...ORDER, totalAmount: 800 }).totalAmount).toBe('800');
  });

  it('edits menu items at their booked price', () => {
    expect(toMenuLines(ORDER)[0].item.price).toBe(450);
  });

  it('round-trips an order, omitting what is not set', () => {
    const input = toOrderInput(toFormValues(ORDER), toMenuLines(ORDER));
    expect(JSON.parse(JSON.stringify(input))).toEqual({
      customerName: 'Maria',
      eventDate: '2026-12-30',
      eventTime: '11:00',
      guestCount: 100,
      items: [{ menuItemId: 'menu-1', quantity: 2 }],
    });
  });
});
