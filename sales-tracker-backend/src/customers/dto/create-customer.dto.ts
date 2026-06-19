import {
  IsNotEmpty,
  IsOptional,
  IsPhoneNumber,
  IsString,
} from 'class-validator';

export class CreateCustomerDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsString()
  @IsNotEmpty()
  address!: string;

  @IsPhoneNumber()
  phone!: string;

  @IsOptional()
  @IsPhoneNumber()
  additionalPhone?: string;
}
