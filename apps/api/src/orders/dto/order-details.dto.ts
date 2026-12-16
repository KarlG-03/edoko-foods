import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { OrderItemDto } from './create-order.dto';

/**
 * Everything an admin can fill in, for both new and edited orders. Only a name
 * and a date are required; anything left out is stored as "not set".
 */
export class OrderDetailsDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  customerName: string;

  @IsDateString()
  eventDate: string;

  @IsString()
  @IsOptional()
  @MaxLength(40)
  customerPhone?: string;

  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, {
    message: 'eventTime must be in HH:mm format',
  })
  @IsOptional()
  eventTime?: string;

  @IsString()
  @IsOptional()
  @MaxLength(300)
  eventLocation?: string;

  @IsInt()
  @Min(1)
  @Max(5000)
  @IsOptional()
  guestCount?: number;

  @IsString()
  @IsOptional()
  @MaxLength(2000)
  notes?: string;

  /** Agreed price. Defaults to the sum of the menu items, if any. */
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(100_000_000)
  @IsOptional()
  totalAmount?: number;

  @IsArray()
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  @IsOptional()
  items?: OrderItemDto[];
}
