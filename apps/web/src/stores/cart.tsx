import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { MenuItem } from '@/lib/types';

export interface CartItem {
  item: MenuItem;
  quantity: number;
}

interface CartValue {
  items: CartItem[];
  count: number;
  total: number;
  add: (item: MenuItem, quantity?: number) => void;
  setQuantity: (id: string, quantity: number) => void;
  remove: (id: string) => void;
  clear: () => void;
}

const STORAGE_KEY = 'edoko-cart';

const CartContext = createContext<CartValue | undefined>(undefined);

function readInitial(): CartItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CartItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(readInitial);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* ignore */
    }
  }, [items]);

  const value = useMemo<CartValue>(() => {
    const add: CartValue['add'] = (item, quantity = 1) =>
      setItems((prev) => {
        const existing = prev.find((c) => c.item.id === item.id);
        if (existing) {
          return prev.map((c) =>
            c.item.id === item.id ? { ...c, quantity: c.quantity + quantity } : c,
          );
        }
        return [...prev, { item, quantity }];
      });

    const setQuantity: CartValue['setQuantity'] = (id, quantity) =>
      setItems((prev) =>
        quantity <= 0
          ? prev.filter((c) => c.item.id !== id)
          : prev.map((c) => (c.item.id === id ? { ...c, quantity } : c)),
      );

    const remove: CartValue['remove'] = (id) =>
      setItems((prev) => prev.filter((c) => c.item.id !== id));

    const clear = () => setItems([]);

    const count = items.reduce((s, c) => s + c.quantity, 0);
    const total = items.reduce((s, c) => s + c.item.price * c.quantity, 0);

    return { items, count, total, add, setQuantity, remove, clear };
  }, [items]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
