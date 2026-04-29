import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class BalanceQueryDto {
  @ApiProperty({
    description: 'Employee identifier used to fetch the local balance.',
    example: 'E1',
  })
  @IsString()
  @IsNotEmpty()
  employeeId!: string;

  @ApiProperty({
    description: 'Location identifier used to fetch the local balance.',
    example: 'L1',
  })
  @IsString()
  @IsNotEmpty()
  locationId!: string;
}
