import { useState } from 'react';
import { Label, NativeSelect } from '@repo/ui';
import { errorMessage } from '@/lib/api';
import { ORDER_STATUSES } from '@/lib/orders';
import type { OrderStatus } from '@/lib/types';

type Props = {
  status: OrderStatus;
  onSave: (status: OrderStatus) => Promise<void>;
};

export function StatusPicker({ status, onSave }: Props) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleChange(next: OrderStatus) {
    setSaving(true);
    setError('');
    try {
      await onSave(next);
    } catch (err) {
      setError(errorMessage(err, 'Could not change the status'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-2">
      <Label htmlFor="order-status">Status</Label>
      <NativeSelect
        id="order-status"
        className="h-11 appearance-auto pr-3"
        value={status}
        disabled={saving}
        onChange={(e) => void handleChange(e.target.value as OrderStatus)}
      >
        {ORDER_STATUSES.map(({ value, label }) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </NativeSelect>
      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
