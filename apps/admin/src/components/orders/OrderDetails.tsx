import { useState } from 'react';
import { Pencil } from 'lucide-react';
import { Button } from '@repo/ui';
import { DetailRow } from '@/components/DetailRow';
import { formatEventDate, formatPeso, formatPrice, formatTime } from '@/lib/orders';
import type { Order, OrderStatus } from '@/lib/types';
import { NotesEditor } from './NotesEditor';
import { OrderSheet } from './OrderSheet';
import { StatusPicker } from './StatusPicker';

function EventDetails({ order }: { order: Order }) {
  return (
    <dl className="divide-y divide-border text-sm">
      <DetailRow label="Time">{order.eventTime && formatTime(order.eventTime)}</DetailRow>
      <DetailRow label="Venue">{order.eventLocation}</DetailRow>
      <DetailRow label="Guests">{order.guestCount}</DetailRow>
      <DetailRow label="Phone">
        {order.customerPhone && (
          <a className="text-primary underline" href={`tel:${order.customerPhone}`}>
            {order.customerPhone}
          </a>
        )}
      </DetailRow>
      {order.customerEmail && <DetailRow label="Email">{order.customerEmail}</DetailRow>}
      {order.specialRequests && (
        <DetailRow label="Customer request">{order.specialRequests}</DetailRow>
      )}
      {order.items.map((item) => (
        <DetailRow key={item.id} label={`${item.menuItem.name} × ${item.quantity}`}>
          {formatPeso(item.subtotal)}
        </DetailRow>
      ))}
      <DetailRow label="Total price">{formatPrice(order.totalAmount)}</DetailRow>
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
