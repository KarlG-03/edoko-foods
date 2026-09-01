import type { OrderStatus } from '@/lib/types';

// Chart colors resolve from the theme tokens in index.css so they follow
// light/dark mode instead of hardcoded hex values.
export const STATUS_COLORS: Record<OrderStatus, string> = {
  PENDING: 'var(--gold)',
  CONFIRMED: 'var(--chart-4)',
  IN_PROGRESS: 'var(--chart-1)',
  COMPLETED: 'var(--success)',
  CANCELLED: 'var(--destructive)',
};

export const CATEGORY_COLORS: Record<string, string> = {
  APPETIZER: 'var(--chart-1)',
  MAIN: 'var(--chart-2)',
  DESSERT: 'var(--chart-5)',
  BEVERAGE: 'var(--chart-4)',
  PACKAGE: 'var(--chart-3)',
};

export const FALLBACK_CHART_COLOR = 'var(--muted-foreground)';

/** Translucent tint of a theme color, for badge/chip backgrounds. */
export function tint(color: string, percent = 15): string {
  return `color-mix(in oklab, ${color} ${percent}%, transparent)`;
}
