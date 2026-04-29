import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import {
  Controller,
  Get,
  NotFoundException,
  Param,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { BalanceService } from './balance.service';
import { BalanceQueryDto } from './dto/balance-query.dto';

@ApiTags('Balances')
@Controller('balances')
export class BalanceController {
  constructor(private readonly balanceService: BalanceService) {}

  @Get()
  @ApiOperation({ summary: 'Get all local balances' })
  @ApiOkResponse({
    description: 'All balances returned successfully.',
    schema: {
      example: {
        data: [
          {
            employeeId: 'E1',
            locationId: 'L1',
            balanceDays: 8,
            updatedAt: '2026-04-28T19:00:00.000Z',
          },
          {
            employeeId: 'E2',
            locationId: 'L1',
            balanceDays: 5,
            updatedAt: '2026-04-28T19:05:00.000Z',
          },
        ],
      },
    },
  })
  async getAllBalances() {
    const balances = await this.balanceService.getAllBalances();

    return {
      data: balances,
    };
  }

  @Get(':employeeId/:locationId')
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  @ApiOperation({ summary: 'Get the local balance for an employee and location' })
  @ApiParam({
    name: 'employeeId',
    description: 'Employee identifier.',
    example: 'E1',
  })
  @ApiParam({
    name: 'locationId',
    description: 'Location identifier.',
    example: 'L1',
  })
  @ApiOkResponse({
    description: 'Balance returned successfully.',
    schema: {
      example: {
        data: {
          employeeId: 'E1',
          locationId: 'L1',
          balanceDays: 8,
          updatedAt: '2026-04-28T19:00:00.000Z',
        },
      },
    },
  })
  @ApiBadRequestResponse({
    description: 'Invalid path parameters.',
    schema: {
      example: {
        statusCode: 400,
        message: ['employeeId should not be empty'],
        error: 'Bad Request',
      },
    },
  })
  @ApiNotFoundResponse({
    description: 'Balance record not found.',
    schema: {
      example: {
        statusCode: 404,
        message: 'Not Found',
        error: 'Balance not found',
      },
    },
  })
  async getBalance(@Param() params: BalanceQueryDto) {
    const balance = await this.balanceService.getBalance(
      params.employeeId,
      params.locationId,
    );

    if (!balance) {
      throw new NotFoundException({
        error: 'Balance not found',
      });
    }

    return {
      data: balance,
    };
  }
}
