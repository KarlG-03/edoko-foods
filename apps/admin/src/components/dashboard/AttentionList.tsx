import { ChevronRight } from 'lucide-react';
import type { AttentionItem, AttentionReason } from '@/lib/dashboard';
import { formatEventDate } from '@/lib/orders';

const REASON_LABELS: Record<AttentionReason, string> = {
  unconfirmed: 'Not confirmed',
  unpriced: 'No price yet',
};

function AttentionRow({ item, onOpen }: { item: AttentionItem; onOpen: () => void }) {
  const { order, reasons } = item;
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex min-h-14 w-full items-center gap-3 px-3 py-2.5 text-left outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 sm:px-4"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
        <div className="min-w-0">
          <p className="font-medium break-words">{order.customerName}</p>
          <p className="text-sm text-muted-foreground">
            {formatEventDate(order.eventDate, { weekday: 'short', month: 'short', day: 'numeric' })}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-1.5">
          {reasons.map((reason) => (
            <span key={reason} className="rounded-full bg-gold px-2 py-0.5 text-xs font-medium text-gold-foreground">
              {REASON_LABELS[reason]}
            </span>
          ))}
        </div>
      </div>
      <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
    </button>
  );
}

type Props = { items: AttentionItem[]; onOpen: (id: string) => void };

export function AttentionList({ items, onOpen }: Props) {
  if (!items.length) {
    return (
      <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-muted-foreground">
        Every upcoming order is confirmed and priced.
      </p>
    );
  }
  return (
    <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
      {items.map((item) => (
        <li key={item.order.id}>
          <AttentionRow item={item} onOpen={() => onOpen(item.order.id)} />
        </li>
      ))}
    </ul>
  );
}
