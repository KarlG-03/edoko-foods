import { useState, type ReactNode } from 'react';
import { Pencil } from 'lucide-react';
import { Button } from '@repo/ui';
import { formatEventDate, formatPeso, formatPrice, formatTime } from '@/lib/orders';
import type { Order, OrderStatus } from '@/lib/types';
import { NotesEditor } from './NotesEditor';
import { OrderSheet } from './OrderSheet';
import { StatusPicker } from './StatusPicker';

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-2">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right font-medium break-words">{children || 'Not set'}</dd>
    </div>
  );
}

function EventDetails({ order }: { order: Order }) {
  return (
    <dl className="divide-y divide-border text-sm">
      <Detail label="Time">{order.eventTime && formatTime(order.eventTime)}</Detail>
      <Detail label="Venue">{order.eventLocation}</Detail>
      <Detail label="Guests">{order.guestCount}</Detail>
      <Detail label="Phone">
        {order.customerPhone && (
          <a className="text-primary underline" href={`tel:${order.customerPhone}`}>
            {order.customerPhone}
          </a>
        )}
      </Detail>
      {order.customerEmail && <Detail label="Email">{order.customerEmail}</Detail>}
      {order.specialRequests && (
        <Detail label="Customer request">{order.specialRequests}</Detail>
      )}
      {order.items.map((item) => (
        <Detail key={item.id} label={`${item.menuItem.name} × ${item.quantity}`}>
          {formatPeso(item.subtotal)}
        </Detail>
      ))}
      <Detail label="Total price">{formatPrice(order.totalAmount)}</Detail>
    </dl>
  );
}

type Props = {
  order: Order;
  onClose: () => void;
  /** Receives the note as typed, so unsaved text carries into the form. */
  onEdit: (notes: string) => void;
  onSaveNotes: (notes: string) => Promise<void>;
  onSaveStatus: (status: OrderStatus) => Promise<void>;
};

export function OrderDetails({ order, onClose, onEdit, onSaveNotes, onSaveStatus }: Props) {
  const saved = order.notes ?? '';
  const [draft, setDraft] = useState(saved);

  async function saveNotes() {
    const notes = draft.trim();
    await onSaveNotes(notes);
    setDraft(notes);
  }

  return (
    <OrderSheet
      title={order.customerName}
      description={formatEventDate(order.eventDate, { dateStyle: 'full' })}
      onClose={onClose}
      keepOpenOnOutsideClick={draft !== saved}
    >
      <div className="flex-1 space-y-6 overflow-y-auto p-4">
        <NotesEditor draft={draft} saved={saved} onDraftChange={setDraft} onSave={saveNotes} />
        <StatusPicker status={order.status} onSave={onSaveStatus} />
        <section className="space-y-1">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium">Order details</h3>
            <Button variant="outline" className="h-11 px-4" onClick={() => onEdit(draft)}>
              <Pencil /> Edit
            </Button>
          </div>
          <EventDetails order={order} />
        </section>
      </div>
    </OrderSheet>
  );
}
