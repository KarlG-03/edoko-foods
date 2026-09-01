export type AdminUser = {
  id: string;
  email: string;
  isSuperAdmin: boolean;
  emailVerified: boolean;
  createdAt: string;
  activeSessionCount: number;
};

export type AdminSession = {
  id: string;
  userAgent: string | null;
  createdAt: string;
  expiresAt: string;
};

export type RecentOrder = {
  id: string;
  customerName: string;
  eventDate: string;
  eventTime: string;
  eventLocation: string;
  guestCount: number;
  status: OrderStatus;
  totalAmount: number;
  createdAt: string;
};

export type MonthlyTrend = {
  month: string;
  year: number;
  monthNum: number;
  orders: number;
  revenue: number;
};

export type TopMenuItem = {
  name: string;
  category: string;
  orderCount: number;
  totalRevenue: number;
};

export type UpcomingEvent = {
  id: string;
  customerName: string;
  eventDate: string;
  eventTime: string;
  eventLocation: string;
  guestCount: number;
  status: OrderStatus;
  totalAmount: number;
};

export type AnalyticsData = {
  monthlyTrend: MonthlyTrend[];
  topMenuItems: TopMenuItem[];
  upcomingEvents: UpcomingEvent[];
  allTime: {
    totalRevenue: number;
    avgOrderValue: number;
    totalOrders: number;
    totalGuests: number;
    bestMonth: string;
    bestMonthRevenue: number;
  };
};

export type AdminStats = {
  userCount: number;
  activeSessionCount: number;
  totalOrders: number;
  pendingOrders: number;
  confirmedOrders: number;
  inProgressOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  upcomingOrders: number;
  menuItemCount: number;
  totalRevenue: number;
  recentOrders: RecentOrder[];
};

export type MenuCategory = 'APPETIZER' | 'MAIN' | 'DESSERT' | 'BEVERAGE' | 'PACKAGE';

export type MenuItem = {
  id: string;
  name: string;
  description: string;
  price: number;
  category: MenuCategory;
  imageUrl?: string;
  isAvailable: boolean;
  createdAt: string;
  updatedAt: string;
};

export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export type OrderItem = {
  id: string;
  menuItemId: string;
  menuItem: MenuItem;
  quantity: number;
  unitPrice: number;
  subtotal: number;
};

export type Order = {
  id: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  eventDate: string;
  eventTime: string;
  eventLocation: string;
  guestCount: number;
  specialRequests?: string;
  status: OrderStatus;
  totalAmount: number;
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
};

export type Notification = {
  id: string;
  orderId?: string;
  order?: Order;
  type: 'IN_APP' | 'EMAIL';
  title: string;
  message: string;
  scheduledAt: string;
  sentAt?: string;
  isRead: boolean;
  createdAt: string;
};

export type NotificationSetting = {
  id: string;
  userId: string;
  notifyOnNewOrder: boolean;
  enableInApp: boolean;
  enableEmail: boolean;
  reminderHoursBefore: number;
};
