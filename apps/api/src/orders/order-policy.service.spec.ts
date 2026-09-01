import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrderPolicyService } from './order-policy.service';

const DAY_MS = 86_400_000;

function makePolicy(env: Record<string, string> = {}): OrderPolicyService {
  const config = { get: (key: string) => env[key] } as unknown as ConfigService;
  return new OrderPolicyService(config);
}

function isoDaysFromNow(days: number): string {
  return new Date(Date.now() + days * DAY_MS).toISOString().slice(0, 10);
}

function makeDto(overrides: Partial<CreateOrderDto> = {}): CreateOrderDto {
  return {
    customerName: 'Maria Santos',
    customerEmail: 'maria@example.com',
    customerPhone: '09171234567',
    eventDate: isoDaysFromNow(30),
    eventTime: '11:00',
    eventLocation: 'Cagayan de Oro',
    guestCount: 100,
    items: [
      { menuItemId: '4b7c2f0a-1111-4222-8333-444455556666', quantity: 1 },
    ],
    ...overrides,
  };
}

describe('OrderPolicyService', () => {
  it('falls back to default rules when env vars are unset or invalid', () => {
    expect(makePolicy().rules).toEqual({ minLeadDays: 3, minGuests: 10 });
    expect(
      makePolicy({ ORDER_MIN_LEAD_DAYS: '-2', ORDER_MIN_GUESTS: 'abc' }).rules,
    ).toEqual({
      minLeadDays: 3,
      minGuests: 10,
    });
  });

  it('reads rules from environment configuration', () => {
    const policy = makePolicy({
      ORDER_MIN_LEAD_DAYS: '7',
      ORDER_MIN_GUESTS: '30',
    });
    expect(policy.rules).toEqual({ minLeadDays: 7, minGuests: 30 });
  });

  it('accepts an order that satisfies lead time and guest minimum', () => {
    expect(() => makePolicy().assertSatisfies(makeDto())).not.toThrow();
  });

  it('rejects an event date inside the lead-time window', () => {
    const dto = makeDto({ eventDate: isoDaysFromNow(1) });
    expect(() => makePolicy().assertSatisfies(dto)).toThrow(
      BadRequestException,
    );
  });

  it('rejects an event date in the past', () => {
    const dto = makeDto({ eventDate: isoDaysFromNow(-1) });
    expect(() => makePolicy().assertSatisfies(dto)).toThrow(
      BadRequestException,
    );
  });

  it('accepts the earliest allowed event date exactly', () => {
    const policy = makePolicy();
    const dto = makeDto({
      eventDate: policy.earliestEventDate().toISOString().slice(0, 10),
    });
    expect(() => policy.assertSatisfies(dto)).not.toThrow();
  });

  it('rejects a guest count below the minimum', () => {
    const dto = makeDto({ guestCount: 5 });
    expect(() => makePolicy().assertSatisfies(dto)).toThrow(
      BadRequestException,
    );
  });
});
