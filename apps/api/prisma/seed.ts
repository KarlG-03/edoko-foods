import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD;
const BCRYPT_ROUNDS = 12;

// ─── Menu items ──────────────────────────────────────────────────────────────
const MENU_ITEMS = [
  // Appetizers
  { name: 'Lumpiang Shanghai', description: 'Crispy pork spring rolls served with sweet chili sauce.', price: 280, category: 'APPETIZER' as const, isAvailable: true },
  { name: 'Dynamite Sticks', description: 'Long green chilies stuffed with seasoned pork and cheese, deep-fried golden.', price: 320, category: 'APPETIZER' as const, isAvailable: true },
  { name: 'Kare-Kare Bites', description: 'Tender oxtail skewers glazed with peanut sauce, served with shrimp paste.', price: 380, category: 'APPETIZER' as const, isAvailable: true },

  // Mains
  { name: 'Lechon Belly', description: 'Slow-roasted crispy pork belly with classic liver sauce on the side.', price: 1_200, category: 'MAIN' as const, isAvailable: true },
  { name: 'Chicken Inasal', description: 'Marinated charcoal-grilled chicken, basted with annatto and calamansi butter.', price: 420, category: 'MAIN' as const, isAvailable: true },
  { name: 'Kare-Kare', description: 'Oxtail and vegetables in a rich peanut sauce, paired with fermented shrimp paste.', price: 680, category: 'MAIN' as const, isAvailable: true },
  { name: 'Sinigang na Baboy', description: 'Pork ribs in a tangy tamarind broth with fresh vegetables.', price: 560, category: 'MAIN' as const, isAvailable: true },
  { name: 'Crispy Pata', description: 'Deep-fried pork leg, extra crispy outside, tender inside. Served with vinegar dip.', price: 950, category: 'MAIN' as const, isAvailable: true },
  { name: 'Pancit Canton', description: 'Stir-fried egg noodles with pork, shrimp, and vegetables — long life on the plate.', price: 480, category: 'MAIN' as const, isAvailable: true },
  { name: 'Beef Caldereta', description: 'Braised beef in a rich tomato and liver sauce with bell peppers and olives.', price: 720, category: 'MAIN' as const, isAvailable: true },

  // Desserts
  { name: 'Leche Flan', description: 'Classic silky caramel custard made with egg yolks and condensed milk.', price: 180, category: 'DESSERT' as const, isAvailable: true },
  { name: 'Bibingka', description: 'Traditional rice cake topped with salted egg, fresh cheese, and grated coconut.', price: 150, category: 'DESSERT' as const, isAvailable: true },
  { name: 'Buko Pandan', description: 'Chilled pandan jelly salad with strips of young coconut in sweetened cream.', price: 120, category: 'DESSERT' as const, isAvailable: true },
  { name: 'Halo-Halo', description: 'Layered shaved ice dessert with leche flan, ube halaya, and mixed sweet preserves.', price: 160, category: 'DESSERT' as const, isAvailable: true },

  // Beverages
  { name: 'Iced Tea (Pitcher)', description: 'House-brewed black tea served over ice, lightly sweetened. Serves 8.', price: 250, category: 'BEVERAGE' as const, isAvailable: true },
  { name: 'Buko Juice (Pitcher)', description: 'Fresh young coconut water with coconut strips. Serves 8.', price: 320, category: 'BEVERAGE' as const, isAvailable: true },
  { name: 'Fruit Punch (Pitcher)', description: 'Tropical fruit blend with calamansi and ginger ale. Serves 8.', price: 280, category: 'BEVERAGE' as const, isAvailable: true },

  // Packages
  { name: 'Silver Package (50 pax)', description: 'Full setup for 50 guests: 3 mains, 1 appetizer, 1 dessert, rice, and beverages.', price: 18_500, category: 'PACKAGE' as const, isAvailable: true },
  { name: 'Gold Package (100 pax)', description: 'Premium setup for 100 guests: 4 mains, 2 appetizers, 2 desserts, rice, and unlimited beverages.', price: 38_000, category: 'PACKAGE' as const, isAvailable: true },
  { name: 'Platinum Package (200 pax)', description: 'Exclusive full-service for 200 guests: 5 mains, 3 appetizers, 3 desserts, live stations, and full bar.', price: 72_000, category: 'PACKAGE' as const, isAvailable: true },
];

// ─── Helpers — anchor on today (UTC midnight) so seeded events stay fresh ────
const ANCHOR = new Date(new Date().setUTCHours(0, 0, 0, 0));

function daysAgo(n: number): Date {
  return new Date(ANCHOR.getTime() - n * 86_400_000);
}

function daysFromNow(n: number): Date {
  return new Date(ANCHOR.getTime() + n * 86_400_000);
}

// ─── Orders ──────────────────────────────────────────────────────────────────
type OrderSeed = {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  eventDate: Date;
  eventTime: string;
  eventLocation: string;
  guestCount: number;
  specialRequests?: string;
  status: 'PENDING' | 'CONFIRMED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  createdAt: Date;
  itemNames: Array<{ name: string; qty: number }>;
};

const ORDER_SEEDS: OrderSeed[] = [
  {
    customerName: 'Maria Santos', customerEmail: 'maria.santos@email.com', customerPhone: '09171234567',
    eventDate: daysFromNow(14), eventTime: '11:00', eventLocation: 'Hotel Kimberly, Cagayan de Oro',
    guestCount: 100, status: 'CONFIRMED', createdAt: daysAgo(5),
    specialRequests: 'Vegetarian option for 10 guests.',
    itemNames: [{ name: 'Gold Package (100 pax)', qty: 1 }, { name: 'Leche Flan', qty: 4 }],
  },
  {
    customerName: 'Jose Reyes', customerEmail: 'jose.reyes@email.com', customerPhone: '09221112233',
    eventDate: daysFromNow(7), eventTime: '18:00', eventLocation: 'Pearlmont Hotel, CDO',
    guestCount: 50, status: 'CONFIRMED', createdAt: daysAgo(10),
    itemNames: [{ name: 'Silver Package (50 pax)', qty: 1 }, { name: 'Halo-Halo', qty: 3 }, { name: 'Iced Tea (Pitcher)', qty: 5 }],
  },
  {
    customerName: 'Ana Cruz', customerEmail: 'ana.cruz@email.com', customerPhone: '09334445566',
    eventDate: daysFromNow(21), eventTime: '12:00', eventLocation: 'Barangay Hall, Lapasan',
    guestCount: 80, status: 'PENDING', createdAt: daysAgo(2),
    specialRequests: 'No pork items.',
    itemNames: [{ name: 'Chicken Inasal', qty: 5 }, { name: 'Sinigang na Baboy', qty: 3 }, { name: 'Pancit Canton', qty: 4 }, { name: 'Lumpiang Shanghai', qty: 3 }, { name: 'Buko Pandan', qty: 5 }],
  },
  {
    customerName: 'Carlos Dela Cruz', customerEmail: 'carlos.dc@email.com', customerPhone: '09455667788',
    eventDate: daysFromNow(30), eventTime: '10:00', eventLocation: 'Xavier University Covered Court',
    guestCount: 200, status: 'PENDING', createdAt: daysAgo(1),
    itemNames: [{ name: 'Platinum Package (200 pax)', qty: 1 }, { name: 'Leche Flan', qty: 8 }, { name: 'Halo-Halo', qty: 6 }],
  },
  {
    customerName: 'Rosario Mendoza', customerEmail: 'rosario.m@email.com', customerPhone: '09566778899',
    eventDate: daysFromNow(3), eventTime: '17:00', eventLocation: 'Pryce Gardens, Cagayan de Oro',
    guestCount: 60, status: 'IN_PROGRESS', createdAt: daysAgo(12),
    itemNames: [{ name: 'Lechon Belly', qty: 2 }, { name: 'Kare-Kare', qty: 3 }, { name: 'Crispy Pata', qty: 2 }, { name: 'Bibingka', qty: 4 }, { name: 'Fruit Punch (Pitcher)', qty: 6 }],
  },
  {
    customerName: 'Roberto Lim', customerEmail: 'roberto.lim@email.com', customerPhone: '09677889900',
    eventDate: daysAgo(15), eventTime: '11:30', eventLocation: 'Limketkai Center, CDO',
    guestCount: 120, status: 'COMPLETED', createdAt: daysAgo(30),
    itemNames: [{ name: 'Gold Package (100 pax)', qty: 1 }, { name: 'Kare-Kare Bites', qty: 5 }, { name: 'Leche Flan', qty: 6 }, { name: 'Buko Juice (Pitcher)', qty: 8 }],
  },
  {
    customerName: 'Luz Garcia', customerEmail: 'luz.garcia@email.com', customerPhone: '09788990011',
    eventDate: daysAgo(30), eventTime: '09:00', eventLocation: 'Philtown Hotel, CDO',
    guestCount: 50, status: 'COMPLETED', createdAt: daysAgo(45),
    itemNames: [{ name: 'Silver Package (50 pax)', qty: 1 }, { name: 'Halo-Halo', qty: 4 }, { name: 'Iced Tea (Pitcher)', qty: 4 }],
  },
  {
    customerName: 'Eduardo Tan', customerEmail: 'edu.tan@email.com', customerPhone: '09899001122',
    eventDate: daysAgo(45), eventTime: '19:00', eventLocation: 'El Meson Restaurant, CDO',
    guestCount: 35, status: 'COMPLETED', createdAt: daysAgo(60),
    itemNames: [{ name: 'Lechon Belly', qty: 1 }, { name: 'Beef Caldereta', qty: 2 }, { name: 'Pancit Canton', qty: 2 }, { name: 'Dynamite Sticks', qty: 3 }, { name: 'Leche Flan', qty: 3 }],
  },
  {
    customerName: 'Carmen Villanueva', customerEmail: 'carmen.v@email.com', customerPhone: '09100112233',
    eventDate: daysAgo(60), eventTime: '12:00', eventLocation: 'SM City CDO, Event Hall',
    guestCount: 80, status: 'COMPLETED', createdAt: daysAgo(75),
    itemNames: [{ name: 'Chicken Inasal', qty: 6 }, { name: 'Kare-Kare', qty: 4 }, { name: 'Lumpiang Shanghai', qty: 5 }, { name: 'Buko Pandan', qty: 6 }, { name: 'Fruit Punch (Pitcher)', qty: 7 }],
  },
  {
    customerName: 'Felipe Bautista', customerEmail: 'felipe.b@email.com', customerPhone: '09211223344',
    eventDate: daysAgo(90), eventTime: '15:00', eventLocation: 'VIP Hotel, Cogon',
    guestCount: 200, status: 'COMPLETED', createdAt: daysAgo(105),
    itemNames: [{ name: 'Platinum Package (200 pax)', qty: 1 }, { name: 'Kare-Kare Bites', qty: 6 }, { name: 'Halo-Halo', qty: 8 }, { name: 'Buko Juice (Pitcher)', qty: 10 }],
  },
  {
    customerName: 'Grace Aquino', customerEmail: 'grace.aquino@email.com', customerPhone: '09322334455',
    eventDate: daysAgo(10), eventTime: '10:00', eventLocation: 'Balulang, CDO',
    guestCount: 30, status: 'COMPLETED', createdAt: daysAgo(25),
    itemNames: [{ name: 'Chicken Inasal', qty: 3 }, { name: 'Sinigang na Baboy', qty: 2 }, { name: 'Bibingka', qty: 3 }, { name: 'Iced Tea (Pitcher)', qty: 3 }],
  },
  {
    customerName: 'Dino Aguilar', customerEmail: 'dino.aguilar@email.com', customerPhone: '09433445566',
    eventDate: daysFromNow(45), eventTime: '11:00', eventLocation: 'Puerto, CDO',
    guestCount: 150, status: 'CANCELLED', createdAt: daysAgo(8),
    specialRequests: 'Date moved, will rebook.',
    itemNames: [{ name: 'Gold Package (100 pax)', qty: 1 }, { name: 'Silver Package (50 pax)', qty: 0 }],
  },
  {
    customerName: 'Nadia Flores', customerEmail: 'nadia.flores@email.com', customerPhone: '09544556677',
    eventDate: daysFromNow(60), eventTime: '18:30', eventLocation: 'Cagayan de Oro City Hall',
    guestCount: 300, status: 'PENDING', createdAt: daysAgo(0),
    specialRequests: 'Government function. Halal options required.',
    itemNames: [{ name: 'Platinum Package (200 pax)', qty: 1 }, { name: 'Gold Package (100 pax)', qty: 1 }],
  },
  {
    customerName: 'Manny Soriano', customerEmail: 'manny.soriano@email.com', customerPhone: '09655667788',
    eventDate: daysFromNow(10), eventTime: '13:00', eventLocation: 'Pueblo de Oro, Cugman',
    guestCount: 75, status: 'CONFIRMED', createdAt: daysAgo(4),
    itemNames: [{ name: 'Lechon Belly', qty: 2 }, { name: 'Pancit Canton', qty: 4 }, { name: 'Crispy Pata', qty: 2 }, { name: 'Kare-Kare Bites', qty: 4 }, { name: 'Leche Flan', qty: 4 }, { name: 'Buko Juice (Pitcher)', qty: 7 }],
  },
  {
    customerName: 'Irene Castro', customerEmail: 'irene.castro@email.com', customerPhone: '09766778899',
    eventDate: daysAgo(20), eventTime: '17:00', eventLocation: 'Gusa, CDO',
    guestCount: 45, status: 'COMPLETED', createdAt: daysAgo(35),
    itemNames: [{ name: 'Beef Caldereta', qty: 3 }, { name: 'Dynamite Sticks', qty: 3 }, { name: 'Buko Pandan', qty: 4 }, { name: 'Iced Tea (Pitcher)', qty: 4 }],
  },
];

// ─── Main ─────────────────────────────────────────────────────────────────────
async function main() {
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error(
      'SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD must be set in apps/api/.env (see .env.example)',
    );
  }

  // 1. Admin user
  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, BCRYPT_ROUNDS);
  const admin = await prisma.user.upsert({
    where: { email: ADMIN_EMAIL },
    update: { passwordHash, isSuperAdmin: true, emailVerifiedAt: new Date() },
    create: { email: ADMIN_EMAIL, passwordHash, isSuperAdmin: true, emailVerifiedAt: new Date() },
  });
  console.log(`✓ Admin:      ${admin.email}`);

  // 2. Menu items — wipe and recreate for clean state
  await prisma.order.deleteMany({});   // cascades to order_items
  await prisma.menuItem.deleteMany({});
  const menuMap = new Map<string, string>();
  for (const item of MENU_ITEMS) {
    const created = await prisma.menuItem.create({ data: item });
    menuMap.set(created.name, created.id);
  }
  console.log(`✓ Menu items: ${menuMap.size} created`);

  // 3. Orders — use fixed event dates so re-runs produce identical data
  let orderCount = 0;
  for (const seed of ORDER_SEEDS) {
    const lineItems = seed.itemNames
      .map(({ name, qty }) => {
        const id = menuMap.get(name);
        const item = MENU_ITEMS.find((m) => m.name === name);
        if (!id || !item || qty <= 0) return null;
        return { menuItemId: id, quantity: qty, unitPrice: item.price, subtotal: item.price * qty };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    const totalAmount = lineItems.reduce((s, i) => s + i.subtotal, 0);

    await prisma.order.create({
      data: {
        customerName: seed.customerName,
        customerEmail: seed.customerEmail,
        customerPhone: seed.customerPhone,
        eventDate: seed.eventDate,
        eventTime: seed.eventTime,
        eventLocation: seed.eventLocation,
        guestCount: seed.guestCount,
        specialRequests: seed.specialRequests,
        status: seed.status,
        totalAmount,
        createdAt: seed.createdAt,
        items: { create: lineItems },
      },
    });
    orderCount++;
  }
  console.log(`✓ Orders:     ${orderCount} created`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
