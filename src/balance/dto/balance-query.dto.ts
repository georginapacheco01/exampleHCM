import { IsNotEmpty, IsString } from 'class-validator';

export class BalanceQueryDto {
  @IsString()
  @IsNotEmpty()
  employeeId!: string;

  @IsString()
  @IsNotEmpty()
  locationId!: string;
}
