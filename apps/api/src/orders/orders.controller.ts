import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { OrderStatus } from '@prisma/client';
import { OrdersService } from './orders.service';
import { OrderPolicyService } from './order-policy.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrderDetailsDto } from './dto/order-details.dto';
import { UpdateOrderNotesDto } from './dto/update-order-notes.dto';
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

  @Post('manual')
  @UseGuards(AdminGuard)
  createManual(@Body() dto: OrderDetailsDto) {
    return this.ordersService.createManual(dto);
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

  @Put(':id')
  @UseGuards(AdminGuard)
  updateDetails(@Param('id') id: string, @Body() dto: OrderDetailsDto) {
    return this.ordersService.updateDetails(id, dto);
  }

  @Patch(':id/status')
  @UseGuards(AdminGuard)
  updateStatus(@Param('id') id: string, @Body() dto: UpdateOrderStatusDto) {
    return this.ordersService.updateStatus(id, dto.status);
  }

  @Patch(':id/notes')
  @UseGuards(AdminGuard)
  updateNotes(@Param('id') id: string, @Body() dto: UpdateOrderNotesDto) {
    return this.ordersService.updateNotes(id, dto.notes);
  }
}
