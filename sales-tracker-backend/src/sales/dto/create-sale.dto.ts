import {
  IsNotEmpty,
  IsNumber,
  IsPositive,
  IsString,
  IsUUID,
} from 'class-validator';

export class CreateSaleDto {
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  amount!: number;

  @IsString()
  @IsNotEmpty()
  productSold!: string;

  @IsUUID(4)
  customerId!: string;

  @IsUUID(4)
  sellerId!: string;
}
