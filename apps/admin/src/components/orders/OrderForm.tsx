import { useState, type ComponentProps } from 'react';
import { Button, Input, Label, Textarea } from '@repo/ui';
import { errorMessage } from '@/lib/api';
import { formatPeso } from '@/lib/orders';
import {
  EMPTY_FORM,
  sumLines,
  toFormValues,
  toMenuLines,
  toOrderInput,
  type OrderFormValues,
} from '@/lib/order-form';
import type { Order, OrderInput } from '@/lib/types';
import { MenuPicker } from './MenuPicker';
import { OrderSheet } from './OrderSheet';

function Field({ label, id, ...props }: { label: string; id: string } & ComponentProps<'input'>) {
  return (
    <div className="min-w-0 space-y-1.5">
      <Label htmlFor={id}>
        {label}
        {props.required && <span className="text-destructive">*</span>}
      </Label>
      <Input id={id} className="h-11" {...props} />
    </div>
  );
}

type Props = {
  /** The order to edit; leave out to add a new one. */
  order?: Order;
  onClose: () => void;
  onSave: (input: OrderInput) => Promise<void>;
};

export function OrderForm({ order, onClose, onSave }: Props) {
  const [form, setForm] = useState(() => (order ? toFormValues(order) : EMPTY_FORM));
  const [bookedLines] = useState(() => (order ? toMenuLines(order) : []));
  const [lines, setLines] = useState(bookedLines);
  const [menuOpen, setMenuOpen] = useState(bookedLines.length > 0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const menuTotal = sumLines(lines);

  const bind = (key: keyof OrderFormValues) => ({
    id: `field-${key}`,
    value: form[key],
    onChange: (e: { target: { value: string } }) =>
      setForm((prev) => ({ ...prev, [key]: e.target.value })),
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.customerName.trim()) {
      setError('Please enter the customer name.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave(toOrderInput(form, lines));
    } catch (err) {
      setError(errorMessage(err, 'Could not save the order'));
      setSaving(false);
    }
  }

  return (
    <OrderSheet
      title={order ? 'Edit order' : 'New order'}
      description="Only the name and date are needed."
      onClose={onClose}
      keepOpenOnOutsideClick
      focusFirstField={!order}
    >
      <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          <Field label="Customer name" required maxLength={120} autoComplete="off" {...bind('customerName')} />
          <div className="grid grid-cols-2 gap-3">
            <Field label="Event date" type="date" required {...bind('eventDate')} />
            <Field label="Time" type="time" {...bind('eventTime')} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="field-notes">Notes</Label>
            <Textarea
              rows={5}
              maxLength={2000}
              placeholder="What are they ordering? Any requests?"
              {...bind('notes')}
            />
          </div>
          <Field label="Phone" type="tel" maxLength={40} autoComplete="off" {...bind('customerPhone')} />
          <Field label="Venue" maxLength={300} autoComplete="off" {...bind('eventLocation')} />
          <div className="grid grid-cols-2 gap-3">
            <Field label="Guests" type="number" inputMode="numeric" min={1} max={5000} {...bind('guestCount')} />
            <Field
              label="Total price (₱)"
              type="number"
              inputMode="decimal"
              min={0}
              step="0.01"
              placeholder={menuTotal > 0 ? String(menuTotal) : undefined}
              {...bind('totalAmount')}
            />
          </div>
          {menuOpen ? (
            <section className="space-y-2">
              <p className="text-sm font-medium">Menu items (optional)</p>
              <MenuPicker
                lines={lines}
                bookedItems={bookedLines.map((l) => l.item)}
                onChange={setLines}
              />
              {menuTotal > 0 && (
                <p className="text-sm text-muted-foreground">
                  Menu total: {formatPeso(menuTotal)}. Used as the price if you leave it blank.
                </p>
              )}
            </section>
          ) : (
            <Button type="button" variant="outline" className="h-11 w-full" onClick={() => setMenuOpen(true)}>
              Add menu items (optional)
            </Button>
          )}
        </div>
        <div className="space-y-2 border-t border-border p-4">
          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
          <Button type="submit" size="xl" className="w-full" disabled={saving}>
            {saving ? 'Saving…' : order ? 'Save changes' : 'Save order'}
          </Button>
        </div>
      </form>
    </OrderSheet>
  );
}
