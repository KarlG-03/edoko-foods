import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { startOfUtcDay } from '../common/date.util';
import { CreateOrderDto } from './dto/create-order.dto';

export type OrderPolicyRules = {
  minLeadDays: number;
  minGuests: number;
};

const DAY_MS = 86_400_000;

/**
 * Booking rules for catering requests. Configurable per deployment via
 * ORDER_MIN_LEAD_DAYS and ORDER_MIN_GUESTS; falls back to sane defaults.
 */
@Injectable()
export class OrderPolicyService {
  readonly rules: OrderPolicyRules;

  constructor(config: ConfigService) {
    this.rules = {
      minLeadDays: readPositiveInt(config.get('ORDER_MIN_LEAD_DAYS'), 3),
      minGuests: readPositiveInt(config.get('ORDER_MIN_GUESTS'), 10),
    };
  }

  /** Earliest bookable event date (UTC midnight, matching stored eventDate). */
  earliestEventDate(now: Date = new Date()): Date {
    return new Date(
      startOfUtcDay(now).getTime() + this.rules.minLeadDays * DAY_MS,
    );
  }

  assertSatisfies(dto: CreateOrderDto): void {
    if (new Date(dto.eventDate) < this.earliestEventDate()) {
      throw new BadRequestException(
        `Event date must be at least ${this.rules.minLeadDays} day(s) from today`,
      );
    }
    if (dto.guestCount < this.rules.minGuests) {
      throw new BadRequestException(
        `We cater events of at least ${this.rules.minGuests} guests`,
      );
    }
  }
}

function readPositiveInt(raw: unknown, fallback: number): number {
  const value = Number(raw);
  return Number.isInteger(value) && value > 0 ? value : fallback;
}
