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

type CreateCall = [
  {
    data: {
      items: { create: unknown };
      totalAmount: number;
      status: string;
    };
  },
];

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

describe('OrdersService', () => {
  let prisma: {
    menuItem: { findMany: jest.Mock };
    order: {
      create: jest.Mock;
      findFirst: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
    };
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
        findUnique: jest.fn().mockResolvedValue({ id: 'order-1' }),
        update: jest.fn().mockResolvedValue({ id: 'order-1' }),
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

    const calls = prisma.order.create.mock.calls as unknown as CreateCall[];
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

  describe('createManual', () => {
    const tomorrow = new Date(Date.now() + 86_400_000)
      .toISOString()
      .slice(0, 10);

    function lastCreateData() {
      const calls = prisma.order.create.mock.calls as unknown as CreateCall[];
      return calls[0][0].data;
    }

    it('records a booking without menu items, as confirmed', async () => {
      await service.createManual({
        customerName: 'Walk-in',
        eventDate: tomorrow,
        notes: '2 trays pancit',
        totalAmount: 3500,
      });

      expect(prisma.menuItem.findMany).not.toHaveBeenCalled();
      expect(lastCreateData()).toMatchObject({
        status: 'CONFIRMED',
        notes: '2 trays pancit',
        totalAmount: 3500,
        items: { create: [] },
      });
    });

    it('totals menu items when no price is given', async () => {
      await service.createManual({
        customerName: 'Walk-in',
        eventDate: tomorrow,
        items: [{ menuItemId: ITEM_A, quantity: 2 }],
      });
      expect(lastCreateData().totalAmount).toBe(1000);
    });

    it('lets an agreed price override the menu total', async () => {
      await service.createManual({
        customerName: 'Walk-in',
        eventDate: tomorrow,
        items: [{ menuItemId: ITEM_A, quantity: 2 }],
        totalAmount: 900,
      });
      expect(lastCreateData().totalAmount).toBe(900);
    });

    it('never emails the customer', async () => {
      await service.createManual({
        customerName: 'Walk-in',
        eventDate: tomorrow,
      });
      expect(email.sendOrderConfirmationEmail).not.toHaveBeenCalled();
    });
  });

  describe('updateDetails', () => {
    beforeEach(() => {
      prisma.order.findUnique.mockResolvedValue({
        id: 'order-1',
        items: [{ menuItemId: ITEM_A, unitPrice: 450 }],
      });
    });

    function updateData(): Record<string, unknown> {
      const calls = prisma.order.update.mock.calls as unknown as Array<
        [{ data: Record<string, unknown> }]
      >;
      return calls[0][0].data;
    }

    it('clears blank details and leaves status and customer input alone', async () => {
      await service.updateDetails('order-1', {
        customerName: 'Maria',
        eventDate: '2027-01-05',
      });

      expect(updateData()).toEqual({
        customerName: 'Maria',
        customerPhone: null,
        eventDate: new Date('2027-01-05'),
        eventTime: null,
        eventLocation: null,
        guestCount: null,
        notes: null,
        totalAmount: 0,
        items: { deleteMany: {}, create: [] },
      });
    });

    it('keeps booked prices and uses menu prices for added items', async () => {
      await service.updateDetails('order-1', {
        customerName: 'Maria',
        eventDate: '2027-01-05',
        items: [
          { menuItemId: ITEM_A, quantity: 2 },
          { menuItemId: ITEM_B, quantity: 1 },
        ],
      });

      // ITEM_A was booked at 450; the menu now says 500.
      expect(updateData()).toMatchObject({
        totalAmount: 1020,
        items: {
          create: [
            { menuItemId: ITEM_A, unitPrice: 450, subtotal: 900 },
            { menuItemId: ITEM_B, unitPrice: 120, subtotal: 120 },
          ],
        },
      });
    });

    it('keeps a booked item that has left the menu', async () => {
      prisma.menuItem.findMany.mockResolvedValue([]);
      await service.updateDetails('order-1', {
        customerName: 'Maria',
        eventDate: '2027-01-05',
        items: [{ menuItemId: ITEM_A, quantity: 1 }],
      });
      expect(updateData().totalAmount).toBe(450);
    });

    it('rejects an unknown order', async () => {
      prisma.order.findUnique.mockResolvedValue(null);
      await expect(
        service.updateDetails('nope', {
          customerName: 'Maria',
          eventDate: '2027-01-05',
        }),
      ).rejects.toThrow(NotFoundException);
      expect(prisma.order.update).not.toHaveBeenCalled();
    });
  });

  describe('updateNotes', () => {
    it.each([
      ['  bring extra plates ', 'bring extra plates'],
      ['   ', null],
    ])('stores %j as %j', async (input, stored) => {
      await service.updateNotes('order-1', input);
      expect(prisma.order.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { notes: stored } }),
      );
    });

    it('rejects an unknown order', async () => {
      prisma.order.findUnique.mockResolvedValue(null);
      await expect(service.updateNotes('nope', 'x')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
