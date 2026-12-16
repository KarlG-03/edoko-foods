import { filterOrders, type OrderFilter } from '@/lib/orders';
import type { Order } from '@/lib/types';
import { cn } from '@/lib/utils';

const FILTERS: { value: OrderFilter; label: string }[] = [
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'past', label: 'Past' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'all', label: 'All' },
];

type Props = {
  orders: Order[];
  active: OrderFilter;
  onChange: (filter: OrderFilter) => void;
};

export function OrderFilterTabs({ orders, active, onChange }: Props) {
  return (
    <div className="flex flex-wrap gap-1.5 sm:gap-2" role="group" aria-label="Filter orders">
      {FILTERS.map(({ value, label }) => (
        <button
          key={value}
          type="button"
          aria-pressed={active === value}
          onClick={() => onChange(value)}
          className={cn(
            'h-11 rounded-full border px-2.5 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:h-9 sm:px-3.5',
            active === value
              ? 'border-transparent bg-primary text-primary-foreground'
              : 'border-border bg-card text-muted-foreground hover:text-foreground',
          )}
        >
          {label} <span className="opacity-75">{filterOrders(orders, value).length}</span>
        </button>
      ))}
    </div>
  );
}
