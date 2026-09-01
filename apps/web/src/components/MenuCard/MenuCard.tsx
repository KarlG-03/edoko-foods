import { Badge } from '@repo/ui';
import { Check, Minus, Plus } from 'lucide-react';
import { useState } from 'react';
import { ImagePlaceholder } from '@/components/ImagePlaceholder';
import { CATEGORY_LABELS, formatPeso } from '@/lib/format';
import { useCart } from '@/stores/cart';
import type { MenuItem } from '@/lib/types';

export function MenuCard({ item }: { item: MenuItem }) {
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const { add } = useCart();

  const handleAdd = () => {
    add(item, qty);
    setAdded(true);
    setQty(1);
    window.setTimeout(() => setAdded(false), 1500);
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-lift">
      <div className="relative aspect-[5/4] overflow-hidden bg-muted">
        {item.imageUrl ? (
          <img
            src={item.imageUrl}
            alt={item.name}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <ImagePlaceholder label="Photo coming soon" className="h-full w-full" />
        )}
        <Badge variant="accent" className="absolute left-3 top-3 shadow-soft">
          {CATEGORY_LABELS[item.category]}
        </Badge>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-display text-lg font-semibold leading-tight">{item.name}</h3>
        {item.description && (
          <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{item.description}</p>
        )}
        <p className="mt-3 text-primary">
          <span className="text-xl font-bold">{formatPeso(item.price)}</span>
          <span className="text-sm font-medium text-muted-foreground"> / serving</span>
        </p>

        <div className="mt-4 flex items-center gap-2">
          <div className="flex items-center rounded-full border border-border bg-background">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              className="grid h-9 w-9 place-items-center rounded-full text-muted-foreground transition hover:text-foreground"
              aria-label="Decrease quantity"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="w-9 text-center text-sm font-semibold tabular-nums">{qty}</span>
            <button
              type="button"
              onClick={() => setQty((q) => q + 1)}
              className="grid h-9 w-9 place-items-center rounded-full text-muted-foreground transition hover:text-foreground"
              aria-label="Increase quantity"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={handleAdd}
            className={
              'flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full text-sm font-semibold shadow-soft transition active:scale-[0.97] ' +
              (added
                ? 'bg-success text-success-foreground'
                : 'bg-primary text-primary-foreground hover:shadow-glow hover:brightness-110')
            }
          >
            {added ? (
              <>
                <Check className="h-4 w-4" /> Added
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" /> Add to order
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}

export default MenuCard;
