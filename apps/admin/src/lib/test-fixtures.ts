import type { Order } from './types';

/** A confirmed, unpriced order on `day` (YYYY-MM-DD), for unit tests. */
export function makeOrder(id: string, day: string, overrides: Partial<Order> = {}): Order {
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
