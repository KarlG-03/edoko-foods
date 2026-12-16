import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  forwardRef,
} from '@nestjs/common';
import { Order, OrderStatus } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { EmailService } from '../email/email.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateOrderDto, OrderItemDto } from './dto/create-order.dto';
import { OrderDetailsDto } from './dto/order-details.dto';
import { OrderPolicyService } from './order-policy.service';
import { startOfUtcDay } from '../common/date.util';

type PricedItem = {
  menuItemId: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
};

function sumSubtotals(items: PricedItem[]): number {
  return items.reduce((sum, i) => sum + i.subtotal, 0);
}

/** Maps admin input to columns; blanks become null so an edit can clear them. */
function toOrderColumns(dto: OrderDetailsDto, items: PricedItem[]) {
  return {
    customerName: dto.customerName,
    customerPhone: dto.customerPhone ?? null,
    eventDate: new Date(dto.eventDate),
    eventTime: dto.eventTime ?? null,
    eventLocation: dto.eventLocation ?? null,
    guestCount: dto.guestCount ?? null,
    notes: dto.notes ?? null,
    totalAmount: dto.totalAmount ?? sumSubtotals(items),
  };
}

@Injectable()
export class OrdersService {
  private readonly log = new Logger(OrdersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
    private readonly orderPolicy: OrderPolicyService,
    @Inject(forwardRef(() => NotificationsService))
    private readonly notificationsService: NotificationsService,
  ) {}

  async findAll(status?: OrderStatus, upcoming?: boolean) {
    if (upcoming) {
      return this.prisma.order.findMany({
        where: {
          eventDate: { gte: startOfUtcDay() },
          status: { notIn: ['CANCELLED'] },
        },
        include: { items: { include: { menuItem: true } } },
        orderBy: { eventDate: 'asc' },
      });
    }
    return this.prisma.order.findMany({
      where: status ? { status } : undefined,
      include: { items: { include: { menuItem: true } } },
      orderBy: { eventDate: 'asc' },
    });
  }

  async findById(id: string) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: { items: { include: { menuItem: true } } },
    });
    if (!order) throw new NotFoundException('Order not found');
    return order;
  }

  async create(dto: CreateOrderDto) {
    this.assertNotSpam(dto);
    this.orderPolicy.assertSatisfies(dto);
    await this.assertNotDuplicate(dto);

    const orderItems = await this.priceItems(dto.items);

    const order = await this.prisma.order.create({
      data: {
        customerName: dto.customerName,
        customerEmail: dto.customerEmail,
        customerPhone: dto.customerPhone,
        eventDate: new Date(dto.eventDate),
        eventTime: dto.eventTime,
        eventLocation: dto.eventLocation,
        guestCount: dto.guestCount,
        specialRequests: dto.specialRequests,
        totalAmount: sumSubtotals(orderItems),
        items: { create: orderItems },
      },
      include: { items: { include: { menuItem: true } } },
    });

    this.log.log(`Order ${order.id} created for ${dto.customerName}`);
    this.dispatchOrderCreatedEffects(order, dto);

    return order;
  }

  /**
   * Records a booking the admin took outside the storefront (phone, chat,
   * walk-in). Booking policy and customer emails don't apply: the admin has
   * already agreed the details with the customer.
   */
  async createManual(dto: OrderDetailsDto) {
    const orderItems = await this.priceItems(dto.items ?? []);

    const order = await this.prisma.order.create({
      data: {
        ...toOrderColumns(dto, orderItems),
        status: OrderStatus.CONFIRMED,
        items: { create: orderItems },
      },
      include: { items: { include: { menuItem: true } } },
    });

    this.log.log(`Order ${order.id} recorded manually`);
    return order;
  }

  /**
   * Replaces an order's details and menu items. Status and what the customer
   * submitted (email, special requests) are left alone.
   */
  async updateDetails(id: string, dto: OrderDetailsDto) {
    const existing = await this.findById(id);
    const bookedPrices = new Map(
      existing.items.map((i) => [i.menuItemId, i.unitPrice]),
    );
    const orderItems = await this.priceItems(dto.items ?? [], bookedPrices);

    const order = await this.prisma.order.update({
      where: { id },
      data: {
        ...toOrderColumns(dto, orderItems),
        items: { deleteMany: {}, create: orderItems },
      },
      include: { items: { include: { menuItem: true } } },
    });

    this.log.log(`Order ${id} details updated`);
    return order;
  }

  /**
   * Prices line items from the menu so clients can never set their own. Items
   * already on the order keep the price they were booked at, even if the menu
   * has since changed or dropped them.
   */
  private async priceItems(
    items: OrderItemDto[],
    bookedPrices: ReadonlyMap<string, number> = new Map(),
  ): Promise<PricedItem[]> {
    if (!items.length) return [];

    const menuItems = await this.prisma.menuItem.findMany({
      where: { id: { in: items.map((i) => i.menuItemId) }, isAvailable: true },
    });
    const priceMap = new Map([
      ...menuItems.map((m) => [m.id, m.price] as const),
      ...bookedPrices,
    ]);

    return items.map(({ menuItemId, quantity }) => {
      const unitPrice = priceMap.get(menuItemId);
      if (unitPrice === undefined) {
        throw new NotFoundException(
          `Menu item ${menuItemId} not found or unavailable`,
        );
      }
      return {
        menuItemId,
        quantity,
        unitPrice,
        subtotal: unitPrice * quantity,
      };
    });
  }

  /** Rejects bot submissions that filled the hidden honeypot field. */
  private assertNotSpam(dto: CreateOrderDto): void {
    if (!dto.website) return;
    this.log.warn('Order submission rejected: honeypot field was filled');
    throw new BadRequestException('Unable to process order');
  }

  /** Rejects a resubmission for the same email and event date. */
  private async assertNotDuplicate(dto: CreateOrderDto): Promise<void> {
    const existing = await this.prisma.order.findFirst({
      where: {
        customerEmail: dto.customerEmail,
        eventDate: new Date(dto.eventDate),
        status: { not: 'CANCELLED' },
      },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException(
        'An order for this email and event date already exists — contact us to update your booking.',
      );
    }
  }

  /** Fire-and-forget side effects — the order is already persisted. */
  private dispatchOrderCreatedEffects(order: Order, dto: CreateOrderDto): void {
    this.notificationsService
      .createOrderNotification(order.id, order.customerName)
      .catch((err) => this.log.warn(`Failed to create notification: ${err}`));

    this.emailService
      .sendOrderConfirmationEmail({
        to: dto.customerEmail,
        customerName: order.customerName,
        orderId: order.id,
        eventDate: order.eventDate,
        eventTime: dto.eventTime,
        eventLocation: dto.eventLocation,
        guestCount: dto.guestCount,
        totalAmount: order.totalAmount,
      })
      .catch((err) =>
        this.log.warn(`Failed to send order confirmation: ${err}`),
      );
  }

  async updateStatus(id: string, status: OrderStatus) {
    await this.findById(id);
    return this.prisma.order.update({
      where: { id },
      data: { status },
      include: { items: { include: { menuItem: true } } },
    });
  }

  async updateNotes(id: string, notes: string) {
    await this.findById(id);
    return this.prisma.order.update({
      where: { id },
      data: { notes: notes.trim() || null },
      include: { items: { include: { menuItem: true } } },
    });
  }

  async findUpcoming(hoursAhead: number) {
    const now = new Date();
    const cutoff = new Date(now.getTime() + hoursAhead * 60 * 60 * 1000);
    return this.prisma.order.findMany({
      where: {
        eventDate: { gte: now, lte: cutoff },
        status: { in: ['PENDING', 'CONFIRMED', 'IN_PROGRESS'] },
      },
      include: { items: { include: { menuItem: true } } },
      orderBy: { eventDate: 'asc' },
    });
  }
}
