import { Module, forwardRef } from '@nestjs/common';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { OrderPolicyService } from './order-policy.service';
import { PrismaModule } from '../database/prisma.module';
import { EmailModule } from '../email/email.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [PrismaModule, EmailModule, forwardRef(() => NotificationsModule)],
  controllers: [OrdersController],
  providers: [OrdersService, OrderPolicyService],
  exports: [OrdersService],
})
export class OrdersModule {}
