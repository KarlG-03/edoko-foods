import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EmailService } from '../email/email.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../database/prisma.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrderPolicyService } from './order-policy.service';
import { OrdersService } from './orders.service';

const ITEM_A = '4b7c2f0a-1111-4222-8333-444455556666';
const ITEM_B = '4b7c2f0a-7777-4888-9999-000011112222';

function makeDto(overrides: Partial<CreateOrderDto> = {}): CreateOrderDto {
  return {
    customerName: 'Maria Santos',
    customerEmail: 'maria@example.com',
    customerPhone: '09171234567',
    eventDate: new Date(Date.now() + 30 * 86_400_000)
      .toISOString()
      .slice(0, 10),
    eventTime: '11:00',
    eventLocation: 'Cagayan de Oro',
    guestCount: 100,
    items: [
      { menuItemId: ITEM_A, quantity: 2 },
      { menuItemId: ITEM_B, quantity: 3 },
    ],
    ...overrides,
  };
}

describe('OrdersService.create', () => {
  let prisma: {
    menuItem: { findMany: jest.Mock };
    order: { create: jest.Mock; findFirst: jest.Mock };
  };
  let email: { sendOrderConfirmationEmail: jest.Mock };
  let notifications: { createOrderNotification: jest.Mock };
  let service: OrdersService;

  beforeEach(() => {
    prisma = {
      menuItem: {
        findMany: jest.fn().mockResolvedValue([
          { id: ITEM_A, price: 500 },
          { id: ITEM_B, price: 120 },
        ]),
      },
      order: {
        create: jest
          .fn()
          .mockImplementation(({ data }) =>
            Promise.resolve({ ...data, id: 'order-1', items: undefined }),
          ),
        findFirst: jest.fn().mockResolvedValue(null),
      },
    };
    email = {
      sendOrderConfirmationEmail: jest.fn().mockResolvedValue(undefined),
    };
    notifications = {
      createOrderNotification: jest.fn().mockResolvedValue(undefined),
    };

    const policy = new OrderPolicyService({
      get: () => undefined,
    } as unknown as ConfigService);

    service = new OrdersService(
      prisma as unknown as PrismaService,
      email as unknown as EmailService,
      policy,
      notifications as unknown as NotificationsService,
    );
  });

  it('recomputes prices server-side and totals the order', async () => {
    await service.create(makeDto());

    const calls = prisma.order.create.mock.calls as unknown as Array<
      [{ data: { items: { create: unknown }; totalAmount: number } }]
    >;
    const { data } = calls[0][0];
    expect(data.items.create).toEqual([
      { menuItemId: ITEM_A, quantity: 2, unitPrice: 500, subtotal: 1000 },
      { menuItemId: ITEM_B, quantity: 3, unitPrice: 120, subtotal: 360 },
    ]);
    expect(data.totalAmount).toBe(1360);
  });

  it('rejects when a menu item is missing or unavailable', async () => {
    prisma.menuItem.findMany.mockResolvedValue([{ id: ITEM_A, price: 500 }]);
    await expect(service.create(makeDto())).rejects.toThrow(NotFoundException);
    expect(prisma.order.create).not.toHaveBeenCalled();
  });

  it('rejects orders that violate the booking policy before touching the database', async () => {
    await expect(service.create(makeDto({ guestCount: 1 }))).rejects.toThrow(
      'We cater events of at least 10 guests',
    );
    expect(prisma.menuItem.findMany).not.toHaveBeenCalled();
  });

  it('rejects submissions that filled the honeypot field before touching the database', async () => {
    await expect(
      service.create(makeDto({ website: 'https://spam.example' })),
    ).rejects.toThrow(BadRequestException);
    expect(prisma.order.findFirst).not.toHaveBeenCalled();
    expect(prisma.order.create).not.toHaveBeenCalled();
  });

  it('rejects a duplicate submission for the same email and event date', async () => {
    prisma.order.findFirst.mockResolvedValue({ id: 'existing-order' });
    await expect(service.create(makeDto())).rejects.toThrow(ConflictException);
    expect(prisma.order.create).not.toHaveBeenCalled();
  });

  it('sends the customer a confirmation email after creating the order', async () => {
    await service.create(makeDto());

    expect(email.sendOrderConfirmationEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'maria@example.com',
        customerName: 'Maria Santos',
        orderId: 'order-1',
        totalAmount: 1360,
      }),
    );
    expect(notifications.createOrderNotification).toHaveBeenCalledWith(
      'order-1',
      'Maria Santos',
    );
  });
});
