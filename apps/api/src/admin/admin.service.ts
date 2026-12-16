import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../database/prisma.service';
import { AuthService } from '../auth/auth.service';
import { startOfUtcDay } from '../common/date.util';

export type AdminUserSummary = {
  id: string;
  email: string;
  isSuperAdmin: boolean;
  emailVerified: boolean;
  createdAt: Date;
  activeSessionCount: number;
};

export type AdminSession = {
  id: string;
  userAgent: string | null;
  createdAt: Date;
  expiresAt: Date;
};

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly authService: AuthService,
  ) {}

  async bootstrap(email: string, secret: string): Promise<{ message: string }> {
    const expectedSecret = this.config.get<string>('ADMIN_BOOTSTRAP_SECRET');
    if (!expectedSecret || secret !== expectedSecret) {
      throw new UnauthorizedException('Invalid bootstrap secret');
    }

    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    if (user.isSuperAdmin) {
      throw new ConflictException('User is already a superadmin');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { isSuperAdmin: true },
    });

    return { message: `${email} is now a superadmin` };
  }

  async getStats() {
    const now = new Date();

    const [
      userCount,
      activeSessionCount,
      totalOrders,
      pendingOrders,
      confirmedOrders,
      inProgressOrders,
      completedOrders,
      cancelledOrders,
      upcomingOrders,
      menuItemCount,
      revenueResult,
      recentOrders,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.refreshToken.count({
        where: { revokedAt: null, expiresAt: { gt: now } },
      }),
      this.prisma.order.count(),
      this.prisma.order.count({ where: { status: 'PENDING' } }),
      this.prisma.order.count({ where: { status: 'CONFIRMED' } }),
      this.prisma.order.count({ where: { status: 'IN_PROGRESS' } }),
      this.prisma.order.count({ where: { status: 'COMPLETED' } }),
      this.prisma.order.count({ where: { status: 'CANCELLED' } }),
      this.prisma.order.count({
        where: {
          eventDate: { gte: startOfUtcDay(now) },
          status: { notIn: ['CANCELLED'] },
        },
      }),
      this.prisma.menuItem.count({ where: { isAvailable: true } }),
      this.prisma.order.aggregate({
        where: { status: 'COMPLETED' },
        _sum: { totalAmount: true },
      }),
      this.prisma.order.findMany({
        orderBy: { createdAt: 'desc' },
        take: 6,
        select: {
          id: true,
          customerName: true,
          eventDate: true,
          eventTime: true,
          eventLocation: true,
          guestCount: true,
          status: true,
          totalAmount: true,
          createdAt: true,
        },
      }),
    ]);

    return {
      userCount,
      activeSessionCount,
      totalOrders,
      pendingOrders,
      confirmedOrders,
      inProgressOrders,
      completedOrders,
      cancelledOrders,
      upcomingOrders,
      menuItemCount,
      totalRevenue: revenueResult._sum.totalAmount ?? 0,
      recentOrders,
    };
  }

  async listUsers(): Promise<AdminUserSummary[]> {
    const users = await this.prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        isSuperAdmin: true,
        emailVerifiedAt: true,
        createdAt: true,
        refreshTokens: {
          where: { revokedAt: null, expiresAt: { gt: new Date() } },
          select: { id: true },
        },
      },
    });

    return users.map((u) => ({
      id: u.id,
      email: u.email,
      isSuperAdmin: u.isSuperAdmin,
      emailVerified: !!u.emailVerifiedAt,
      createdAt: u.createdAt,
      activeSessionCount: u.refreshTokens.length,
    }));
  }

  async getUser(userId: string): Promise<AdminUserSummary> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        isSuperAdmin: true,
        emailVerifiedAt: true,
        createdAt: true,
        refreshTokens: {
          where: { revokedAt: null, expiresAt: { gt: new Date() } },
          select: { id: true },
        },
      },
    });
    if (!user) throw new NotFoundException('User not found');

    return {
      id: user.id,
      email: user.email,
      isSuperAdmin: user.isSuperAdmin,
      emailVerified: !!user.emailVerifiedAt,
      createdAt: user.createdAt,
      activeSessionCount: user.refreshTokens.length,
    };
  }

  async getUserSessions(userId: string): Promise<AdminSession[]> {
    const tokens = await this.prisma.refreshToken.findMany({
      where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
      select: { id: true, userAgent: true, createdAt: true, expiresAt: true },
    });
    return tokens;
  }

  async revokeUserTokens(userId: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });
    if (!user) throw new NotFoundException('User not found');
    await this.authService.revokeAllTokensForUser(userId);
  }

  async revokeSession(tokenId: string): Promise<void> {
    const token = await this.prisma.refreshToken.findUnique({
      where: { id: tokenId },
      select: { id: true, revokedAt: true },
    });
    if (!token) throw new NotFoundException('Session not found');
    if (token.revokedAt)
      throw new BadRequestException('Session already revoked');

    await this.prisma.refreshToken.update({
      where: { id: tokenId },
      data: { revokedAt: new Date() },
    });
  }

  async toggleSuperAdmin(
    targetUserId: string,
    requestingUserId: string,
  ): Promise<{ isSuperAdmin: boolean }> {
    if (targetUserId === requestingUserId) {
      throw new BadRequestException('Cannot modify your own superadmin status');
    }
    const user = await this.prisma.user.findUnique({
      where: { id: targetUserId },
      select: { isSuperAdmin: true },
    });
    if (!user) throw new NotFoundException('User not found');

    const updated = await this.prisma.user.update({
      where: { id: targetUserId },
      data: { isSuperAdmin: !user.isSuperAdmin },
      select: { isSuperAdmin: true },
    });
    return { isSuperAdmin: updated.isSuperAdmin };
  }

  async getAnalytics() {
    const now = new Date();

    // Fetch all completed orders with items for revenue calculations
    const allOrders = await this.prisma.order.findMany({
      select: {
        id: true,
        status: true,
        totalAmount: true,
        guestCount: true,
        eventDate: true,
        createdAt: true,
        items: {
          select: {
            quantity: true,
            subtotal: true,
            menuItem: { select: { name: true, category: true } },
          },
        },
      },
    });

    // Monthly trend — last 6 months
    const monthlyMap = new Map<
      string,
      {
        month: string;
        year: number;
        monthNum: number;
        orders: number;
        revenue: number;
      }
    >();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      monthlyMap.set(key, {
        month: d.toLocaleString('en-PH', { month: 'short' }),
        year: d.getFullYear(),
        monthNum: d.getMonth() + 1,
        orders: 0,
        revenue: 0,
      });
    }

    for (const order of allOrders) {
      const d = new Date(order.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (monthlyMap.has(key)) {
        const slot = monthlyMap.get(key)!;
        slot.orders += 1;
        if (order.status === 'COMPLETED') slot.revenue += order.totalAmount;
      }
    }
    const monthlyTrend = Array.from(monthlyMap.values());

    // All-time revenue stats (completed only)
    const completedOrders = allOrders.filter((o) => o.status === 'COMPLETED');
    const totalRevenue = completedOrders.reduce((s, o) => s + o.totalAmount, 0);
    const avgOrderValue =
      completedOrders.length > 0 ? totalRevenue / completedOrders.length : 0;
    const totalGuests = completedOrders.reduce(
      (s, o) => s + (o.guestCount ?? 0),
      0,
    );

    // Best month by revenue
    const allMonthlyRevMap = new Map<string, number>();
    for (const order of completedOrders) {
      const d = new Date(order.createdAt);
      const key = d.toLocaleString('en-PH', { month: 'long', year: 'numeric' });
      allMonthlyRevMap.set(
        key,
        (allMonthlyRevMap.get(key) ?? 0) + order.totalAmount,
      );
    }
    let bestMonth = '—';
    let bestMonthRevenue = 0;
    for (const [month, rev] of allMonthlyRevMap) {
      if (rev > bestMonthRevenue) {
        bestMonthRevenue = rev;
        bestMonth = month;
      }
    }

    // Top menu items by order frequency (across ALL orders)
    const itemMap = new Map<
      string,
      {
        name: string;
        category: string;
        orderCount: number;
        totalRevenue: number;
      }
    >();
    for (const order of allOrders) {
      for (const item of order.items) {
        const key = item.menuItem.name;
        const existing = itemMap.get(key);
        if (existing) {
          existing.orderCount += item.quantity;
          existing.totalRevenue += item.subtotal;
        } else {
          itemMap.set(key, {
            name: item.menuItem.name,
            category: item.menuItem.category,
            orderCount: item.quantity,
            totalRevenue: item.subtotal,
          });
        }
      }
    }
    const topMenuItems = Array.from(itemMap.values())
      .sort((a, b) => b.orderCount - a.orderCount)
      .slice(0, 8);

    // Upcoming events
    const upcomingEvents = await this.prisma.order.findMany({
      where: {
        eventDate: { gte: startOfUtcDay(now) },
        status: { notIn: ['CANCELLED'] },
      },
      orderBy: { eventDate: 'asc' },
      take: 10,
      select: {
        id: true,
        customerName: true,
        eventDate: true,
        eventTime: true,
        eventLocation: true,
        guestCount: true,
        status: true,
        totalAmount: true,
      },
    });

    return {
      monthlyTrend,
      topMenuItems,
      upcomingEvents,
      allTime: {
        totalRevenue,
        avgOrderValue,
        totalOrders: allOrders.length,
        totalGuests,
        bestMonth,
        bestMonthRevenue,
      },
    };
  }

  async deleteUser(
    targetUserId: string,
    requestingUserId: string,
  ): Promise<void> {
    if (targetUserId === requestingUserId) {
      throw new BadRequestException('Cannot delete your own account via admin');
    }
    const user = await this.prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true },
    });
    if (!user) throw new NotFoundException('User not found');
    await this.prisma.user.delete({ where: { id: targetUserId } });
  }
}
