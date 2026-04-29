import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsString, Min } from 'class-validator';

export class CreateTimeOffRequestDto {
  @ApiProperty({
    description: 'Employee identifier used to locate the balance record.',
    example: 'E1',
  })
  @IsString()
  @IsNotEmpty()
  employeeId!: string;

  @ApiProperty({
    description: 'Location identifier associated with the employee balance.',
    example: 'L1',
  })
  @IsString()
  @IsNotEmpty()
  locationId!: string;

  @ApiProperty({
    description: 'Number of time-off days requested.',
    example: 2,
    default: 1,
    minimum: 1,
  })
  @IsInt()
  @Min(1)
  days: number = 1;
}
