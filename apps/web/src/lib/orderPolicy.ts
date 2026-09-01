import { publicJson } from '@/lib/api';

export type OrderPolicy = {
  minLeadDays: number;
  minGuests: number;
};

/** Mirrors the API defaults; used until the live policy loads (or if it fails). */
export const DEFAULT_ORDER_POLICY: OrderPolicy = { minLeadDays: 3, minGuests: 10 };

export async function fetchOrderPolicy(): Promise<OrderPolicy> {
  try {
    const policy = await publicJson<Partial<OrderPolicy>>('/api/orders/policy');
    return {
      minLeadDays: policy.minLeadDays ?? DEFAULT_ORDER_POLICY.minLeadDays,
      minGuests: policy.minGuests ?? DEFAULT_ORDER_POLICY.minGuests,
    };
  } catch {
    return DEFAULT_ORDER_POLICY;
  }
}

/** Earliest bookable event date as a YYYY-MM-DD string for the date input. */
export function earliestEventDate(policy: OrderPolicy, now: Date = new Date()): string {
  const date = new Date(now);
  date.setDate(date.getDate() + policy.minLeadDays);
  return date.toISOString().slice(0, 10);
}
