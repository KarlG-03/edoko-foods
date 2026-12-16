import type { MenuItem, Order, OrderInput } from '@/lib/types';

export type MenuLine = { item: MenuItem; quantity: number };

export const EMPTY_FORM = {
  customerName: '',
  eventDate: '',
  eventTime: '',
  customerPhone: '',
  eventLocation: '',
  guestCount: '',
  totalAmount: '',
  notes: '',
};

export type OrderFormValues = typeof EMPTY_FORM;

export function sumLines(lines: MenuLine[]): number {
  return lines.reduce((sum, l) => sum + l.item.price * l.quantity, 0);
}

/** The order's menu items at the price they were booked, not today's price. */
export function toMenuLines(order: Order): MenuLine[] {
  return order.items.map(({ menuItem, unitPrice, quantity }) => ({
    item: { id: menuItem.id, name: menuItem.name, price: unitPrice },
    quantity,
  }));
}

/**
 * Price is left blank when it is just the menu total, so it keeps following
 * the menu items as they are edited. A price agreed by hand stays put.
 */
export function toFormValues(order: Order): OrderFormValues {
  const followsMenu = order.totalAmount === sumLines(toMenuLines(order));
  return {
    customerName: order.customerName,
    eventDate: order.eventDate.slice(0, 10),
    eventTime: order.eventTime ?? '',
    customerPhone: order.customerPhone ?? '',
    eventLocation: order.eventLocation ?? '',
    guestCount: order.guestCount === null ? '' : String(order.guestCount),
    totalAmount: followsMenu ? '' : String(order.totalAmount),
    notes: order.notes ?? '',
  };
}

/** Leaves out anything blank, so the API stores it as "not set". */
export function toOrderInput(form: OrderFormValues, lines: MenuLine[]): OrderInput {
  const text = (value: string) => value.trim() || undefined;
  const number = (value: string) => (value === '' ? undefined : Number(value));
  return {
    customerName: form.customerName.trim(),
    eventDate: form.eventDate,
    eventTime: text(form.eventTime),
    customerPhone: text(form.customerPhone),
    eventLocation: text(form.eventLocation),
    guestCount: number(form.guestCount),
    totalAmount: number(form.totalAmount),
    notes: text(form.notes),
    items: lines.map((l) => ({ menuItemId: l.item.id, quantity: l.quantity })),
  };
}
