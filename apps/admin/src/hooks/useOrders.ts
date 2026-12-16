import { useCallback, useEffect, useState } from 'react';
import { adminFetch } from '@/lib/api';
import type { OrderInput, Order, OrderStatus } from '@/lib/types';

type LoadState = 'loading' | 'ready' | 'error';

/** Loads every order and keeps the local list in step with each change. */
export function useOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadState, setLoadState] = useState<LoadState>('loading');

  const load = useCallback(
    () =>
      adminFetch<Order[]>('/api/orders')
        .then((data) => {
          setOrders(data);
          setLoadState('ready');
        })
        .catch(() => setLoadState('error')),
    [],
  );

  useEffect(() => {
    void load();
  }, [load]);

  function retry() {
    setLoadState('loading');
    void load();
  }

  async function createOrder(input: OrderInput): Promise<Order> {
    const created = await adminFetch<Order>('/api/orders/manual', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    setOrders((prev) => [...prev, created]);
    return created;
  }

  async function changeOrder(method: 'PATCH' | 'PUT', path: string, body: object): Promise<void> {
    const updated = await adminFetch<Order>(`/api/orders/${path}`, {
      method,
      body: JSON.stringify(body),
    });
    setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
  }

  const saveNotes = (id: string, notes: string) => changeOrder('PATCH', `${id}/notes`, { notes });
  const saveStatus = (id: string, status: OrderStatus) => changeOrder('PATCH', `${id}/status`, { status });
  const saveDetails = (id: string, input: OrderInput) => changeOrder('PUT', id, input);

  return { orders, loadState, retry, createOrder, saveDetails, saveNotes, saveStatus };
}
