import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { OrderStatus } from '@prisma/client';
import { OrdersService } from './orders.service';
import { OrderPolicyService } from './order-policy.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { PublicRoute } from '../common/decorators/public-route.decorator';
import { AdminGuard } from '../admin/admin.guard';

// Order submission is public and creates DB rows + admin emails — keep it slow.
const ORDER_SUBMIT_THROTTLE = { default: { ttl: 60_000, limit: 5 } };

@Controller('orders')
export class OrdersController {
  constructor(
    private readonly ordersService: OrdersService,
    private readonly orderPolicy: OrderPolicyService,
  ) {}

  @Post()
  @PublicRoute()
  @Throttle(ORDER_SUBMIT_THROTTLE)
  create(@Body() dto: CreateOrderDto) {
    return this.ordersService.create(dto);
  }

  @Get('policy')
  @PublicRoute()
  getPolicy() {
    return this.orderPolicy.rules;
  }

  @Get()
  @UseGuards(AdminGuard)
  findAll(
    @Query('status') status?: OrderStatus,
    @Query('upcoming') upcoming?: string,
  ) {
    return this.ordersService.findAll(status, upcoming === 'true');
  }

  @Get(':id')
  @UseGuards(AdminGuard)
  findById(@Param('id') id: string) {
    return this.ordersService.findById(id);
  }

  @Patch(':id/status')
  @UseGuards(AdminGuard)
  updateStatus(@Param('id') id: string, @Body() dto: UpdateOrderStatusDto) {
    return this.ordersService.updateStatus(id, dto.status);
  }
}
