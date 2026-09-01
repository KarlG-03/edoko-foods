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
import { CreateOrderDto } from './dto/create-order.dto';
import { OrderPolicyService } from './order-policy.service';
import { startOfUtcDay } from '../common/date.util';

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

    const menuItemIds = dto.items.map((i) => i.menuItemId);
    const menuItems = await this.prisma.menuItem.findMany({
      where: { id: { in: menuItemIds }, isAvailable: true },
    });

    const priceMap = new Map(menuItems.map((m) => [m.id, m.price]));

    const orderItems = dto.items.map((item) => {
      const unitPrice = priceMap.get(item.menuItemId);
      if (unitPrice === undefined) {
        throw new NotFoundException(
          `Menu item ${item.menuItemId} not found or unavailable`,
        );
      }
      return {
        menuItemId: item.menuItemId,
        quantity: item.quantity,
        unitPrice,
        subtotal: unitPrice * item.quantity,
      };
    });

    const totalAmount = orderItems.reduce((sum, i) => sum + i.subtotal, 0);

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
        totalAmount,
        items: { create: orderItems },
      },
      include: { items: { include: { menuItem: true } } },
    });

    this.log.log(`Order ${order.id} created for ${dto.customerName}`);
    this.dispatchOrderCreatedEffects(order);

    return order;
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
  private dispatchOrderCreatedEffects(order: Order): void {
    this.notificationsService
      .createOrderNotification(order.id, order.customerName)
      .catch((err) => this.log.warn(`Failed to create notification: ${err}`));

    this.emailService
      .sendOrderConfirmationEmail({
        to: order.customerEmail,
        customerName: order.customerName,
        orderId: order.id,
        eventDate: order.eventDate,
        eventTime: order.eventTime,
        eventLocation: order.eventLocation,
        guestCount: order.guestCount,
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
