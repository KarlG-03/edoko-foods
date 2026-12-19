import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { Button, Skeleton } from '@repo/ui';
import { OrderCard } from '@/components/orders/OrderCard';
import { OrderDetails } from '@/components/orders/OrderDetails';
import { OrderForm } from '@/components/orders/OrderForm';
import { OrderFilterTabs } from '@/components/orders/OrderFilterTabs';
import { LoadError } from '@/components/orders/LoadError';
import { useOrders } from '@/hooks/useOrders';
import { filterOrders, groupOf, type OrderFilter } from '@/lib/orders';
import type { Order, OrderInput } from '@/lib/types';

const EMPTY_MESSAGES: Record<OrderFilter, string> = {
  upcoming: 'No upcoming orders. Tap “New order” to add one.',
  past: 'No past orders yet.',
  cancelled: 'No cancelled orders.',
  all: 'No orders yet. Tap “New order” to add your first one.',
};

function OrderList({ orders, filter, onOpen }: {
  orders: Order[];
  filter: OrderFilter;
  onOpen: (id: string) => void;
}) {
  const visible = filterOrders(orders, filter);
  if (!visible.length) {
    return (
      <p className="rounded-xl border border-dashed border-border px-4 py-14 text-center text-muted-foreground">
        {EMPTY_MESSAGES[filter]}
      </p>
    );
  }
  return (
    <ul className="space-y-3">
      {visible.map((order) => (
        <li key={order.id}>
          <OrderCard order={order} onOpen={() => onOpen(order.id)} />
        </li>
      ))}
    </ul>
  );
}

function LoadingList() {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading orders">
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="h-28 w-full rounded-xl" />
      ))}
    </div>
  );
}

/** The open order lives in `?order=<id>` so other pages can link straight to it. */
function useOpenOrderParam() {
  const [params, setParams] = useSearchParams();
  const openId = params.get('order');
  // Replace rather than push, so Back returns to the page the admin came from.
  const setOpenId = (id: string | null) => setParams(id ? { order: id } : {}, { replace: true });
  return { openId, setOpenId };
}

export function OrdersPage() {
  const { orders, loadState, retry, createOrder, saveDetails, saveNotes, saveStatus } = useOrders();
  const [filter, setFilter] = useState<OrderFilter>('upcoming');
  const { openId, setOpenId } = useOpenOrderParam();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Order | null>(null);

  const openOrder = orders.find((o) => o.id === openId);

  async function handleCreate(input: OrderInput) {
    const created = await createOrder(input);
    setCreating(false);
    // Land on the tab that holds the new order so it is never out of sight.
    setFilter(groupOf(created));
  }

  async function handleEdit(id: string, input: OrderInput) {
    await saveDetails(id, input);
    setEditing(null);
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-semibold">Orders</h1>
        <Button size="xl" className="px-5" disabled={loadState !== 'ready'} onClick={() => setCreating(true)}>
          <Plus /> New order
        </Button>
      </div>

      {loadState === 'loading' && <LoadingList />}
      {loadState === 'error' && <LoadError onRetry={retry} />}
      {loadState === 'ready' && (
        <>
          <OrderFilterTabs orders={orders} active={filter} onChange={setFilter} />
          <OrderList orders={orders} filter={filter} onOpen={setOpenId} />
        </>
      )}

      {creating && <OrderForm onClose={() => setCreating(false)} onSave={handleCreate} />}
      {editing && (
        <OrderForm
          key={editing.id}
          order={editing}
          onClose={() => setEditing(null)}
          onSave={(input) => handleEdit(editing.id, input)}
        />
      )}
      {openOrder && !editing && (
        <OrderDetails
          key={openOrder.id}
          order={openOrder}
          onClose={() => setOpenId(null)}
          onEdit={(notes) => setEditing({ ...openOrder, notes })}
          onSaveNotes={(notes) => saveNotes(openOrder.id, notes)}
          onSaveStatus={(status) => saveStatus(openOrder.id, status)}
        />
      )}
    </div>
  );
}
