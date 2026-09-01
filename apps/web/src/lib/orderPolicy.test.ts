import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_ORDER_POLICY,
  earliestEventDate,
  fetchOrderPolicy,
} from './orderPolicy';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('earliestEventDate', () => {
  it('adds the minimum lead days to today', () => {
    const now = new Date('2026-09-02T12:00:00Z');
    expect(earliestEventDate({ minLeadDays: 3, minGuests: 10 }, now)).toBe('2026-09-05');
  });

  it('rolls over month boundaries', () => {
    const now = new Date('2026-09-29T12:00:00Z');
    expect(earliestEventDate({ minLeadDays: 3, minGuests: 10 }, now)).toBe('2026-10-02');
  });
});

describe('fetchOrderPolicy', () => {
  it('returns defaults when the API is unreachable', async () => {
    await expect(fetchOrderPolicy()).resolves.toEqual(DEFAULT_ORDER_POLICY);
  });

  it('merges a partial API response over the defaults', async () => {
    vi.stubEnv('VITE_API_URL', 'https://api.example.com');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ minLeadDays: 7 }),
      }),
    );

    await expect(fetchOrderPolicy()).resolves.toEqual({
      minLeadDays: 7,
      minGuests: DEFAULT_ORDER_POLICY.minGuests,
    });
  });
});
