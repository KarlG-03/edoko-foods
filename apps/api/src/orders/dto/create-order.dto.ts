import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsEmail,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class OrderItemDto {
  @IsUUID()
  menuItemId: string;

  @IsInt()
  @Min(1)
  @Max(100)
  quantity: number;
}

export class CreateOrderDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  customerName: string;

  @IsEmail()
  @MaxLength(254)
  customerEmail: string;

  @Matches(/^[0-9+()\-\s]{7,20}$/, {
    message: 'customerPhone must be a valid phone number',
  })
  customerPhone: string;

  @IsDateString()
  eventDate: string;

  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, {
    message: 'eventTime must be in HH:mm format',
  })
  eventTime: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  eventLocation: string;

  @IsInt()
  @Min(1)
  @Max(5000)
  guestCount: number;

  @IsString()
  @IsOptional()
  @MaxLength(1000)
  specialRequests?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items: OrderItemDto[];

  // Honeypot: hidden on the form, so humans leave it empty; bots that
  // auto-fill every field reveal themselves here.
  @IsString()
  @IsOptional()
  @MaxLength(200)
  website?: string;
}
