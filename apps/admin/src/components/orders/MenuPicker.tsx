import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Button, Input, NativeSelect } from '@repo/ui';
import { adminFetch } from '@/lib/api';
import type { MenuLine } from '@/lib/order-form';
import { formatPeso } from '@/lib/orders';
import type { MenuItem } from '@/lib/types';

const MAX_QUANTITY = 100;

type Props = {
  lines: MenuLine[];
  /** Items already on the order, which keep their booked price if re-added. */
  bookedItems: MenuItem[];
  onChange: (lines: MenuLine[]) => void;
};

function LineRow({
  line,
  onQuantity,
  onRemove,
}: {
  line: MenuLine;
  onQuantity: (quantity: number) => void;
  onRemove: () => void;
}) {
  const { item, quantity } = line;
  return (
    <li className="flex items-center gap-2 text-sm">
      <span className="min-w-0 flex-1 break-words">
        {item.name} <span className="text-muted-foreground">{formatPeso(item.price)}</span>
      </span>
      <Input
        type="number"
        inputMode="numeric"
        min={1}
        max={MAX_QUANTITY}
        required
        aria-label={`Quantity of ${item.name}`}
        className="h-11 w-20"
        value={quantity || ''}
        onChange={(e) => onQuantity(Number(e.target.value))}
      />
      <Button
        type="button"
        variant="ghost"
        className="size-11"
        aria-label={`Remove ${item.name}`}
        onClick={onRemove}
      >
        <X />
      </Button>
    </li>
  );
}

export function MenuPicker({ lines, bookedItems, onChange }: Props) {
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    adminFetch<MenuItem[]>('/api/menu')
      .then(setMenu)
      .catch(() => setFailed(true));
  }, []);

  const choices = [...bookedItems, ...menu.filter((m) => !bookedItems.some((b) => b.id === m.id))];
  const available = choices.filter((m) => !lines.some((l) => l.item.id === m.id));

  function add(id: string) {
    const item = choices.find((m) => m.id === id);
    if (item) onChange([...lines, { item, quantity: 1 }]);
  }

  if (failed) {
    return (
      <p className="text-sm text-muted-foreground">
        The menu could not be loaded. You can write the food in the notes instead.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <ul className="space-y-2">
        {lines.map((line) => (
          <LineRow
            key={line.item.id}
            line={line}
            onQuantity={(quantity) =>
              onChange(lines.map((l) => (l === line ? { ...l, quantity } : l)))
            }
            onRemove={() => onChange(lines.filter((l) => l !== line))}
          />
        ))}
      </ul>
      <NativeSelect
        aria-label="Add a menu item"
        className="h-11 appearance-auto pr-3"
        value=""
        onChange={(e) => add(e.target.value)}
      >
        <option value="">Choose a menu item…</option>
        {available.map((m) => (
          <option key={m.id} value={m.id}>
            {m.name} ({formatPeso(m.price)})
          </option>
        ))}
      </NativeSelect>
    </div>
  );
}
