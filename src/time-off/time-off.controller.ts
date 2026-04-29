import {
  Body,
  ConflictException,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiCreatedResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { TimeOffService } from './time-off.service';
import { CreateTimeOffRequestDto } from './dto/create-time-off-request.dto';

@ApiTags('Time Off')
@Controller('time-off')
export class TimeOffController {
  constructor(private readonly timeOffService: TimeOffService) {}

  @Post('request')
  @HttpCode(HttpStatus.CREATED)
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  @ApiOperation({ summary: 'Create a time-off request' })
  @ApiBody({ type: CreateTimeOffRequestDto })
  @ApiCreatedResponse({
    description: 'Time-off request created successfully.',
    schema: {
      example: {
        data: {
          id: '2a5d8ef1-9d94-4ec0-b093-60c7fd6f7ec8',
          employeeId: 'E1',
          locationId: 'L1',
          days: 2,
          status: 'APPROVED',
          createdAt: '2026-04-28T19:00:00.000Z',
          updatedAt: '2026-04-28T19:00:00.000Z',
        },
      },
    },
  })
  @ApiBadRequestResponse({
    description: 'Invalid request body.',
    schema: {
      example: {
        statusCode: 400,
        message: ['days must not be less than 1'],
        error: 'Bad Request',
      },
    },
  })
  async createRequest(@Body() dto: CreateTimeOffRequestDto) {
    try {
      const request = await this.timeOffService.createRequest(dto);

      return {
        data: request,
      };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to create request';

      if (message === 'Insufficient balance') {
        throw new ConflictException({
          error: message,
        });
      }

      throw error;
    }
  }
}
