export type MenuItem = {
  id: string;
  name: string;
  price: number;
};

export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export type OrderItem = {
  id: string;
  menuItem: MenuItem;
  quantity: number;
  /** Price when booked; the menu price may have changed since. */
  unitPrice: number;
  subtotal: number;
};

export type Order = {
  id: string;
  customerName: string;
  customerEmail: string | null;
  customerPhone: string | null;
  eventDate: string;
  eventTime: string | null;
  eventLocation: string | null;
  guestCount: number | null;
  /** What the customer typed on the storefront. */
  specialRequests: string | null;
  /** What the admin wrote. */
  notes: string | null;
  status: OrderStatus;
  /** 0 means no price has been agreed yet. */
  totalAmount: number;
  items: OrderItem[];
};

/** What the admin fills in, for both new and edited orders. */
export type OrderInput = {
  customerName: string;
  eventDate: string;
  customerPhone?: string;
  eventTime?: string;
  eventLocation?: string;
  guestCount?: number;
  notes?: string;
  totalAmount?: number;
  items?: { menuItemId: string; quantity: number }[];
};
