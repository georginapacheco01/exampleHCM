import { ConflictException } from '@nestjs/common';
import {
  TimeOffRequest,
  TimeOffRequestStatus,
} from '../../../src/entities/time-off-request.entity';
import { CreateTimeOffRequestDto } from '../../../src/time-off/dto/create-time-off-request.dto';
import { TimeOffController } from '../../../src/time-off/time-off.controller';
import { TimeOffService } from '../../../src/time-off/time-off.service';

describe('TimeOffController', () => {
  let controller: TimeOffController;
  let timeOffService: jest.Mocked<Pick<TimeOffService, 'createRequest'>>;

  const dto: CreateTimeOffRequestDto = {
    employeeId: 'E1',
    locationId: 'L1',
    days: 2,
  };

  const request: TimeOffRequest = {
    id: 'request-1',
    employeeId: 'E1',
    locationId: 'L1',
    days: 2,
    status: TimeOffRequestStatus.APPROVED,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    timeOffService = {
      createRequest: jest.fn(),
    };

    controller = new TimeOffController(timeOffService as TimeOffService);
  });

  it('returns the created request wrapped in a data object', async () => {
    timeOffService.createRequest.mockResolvedValue(request);

    await expect(controller.createRequest(dto)).resolves.toEqual({
      data: request,
    });
  });

  it('throws ConflictException when the balance is insufficient', async () => {
    timeOffService.createRequest.mockRejectedValue(
      new Error('Insufficient balance'),
    );

    await expect(controller.createRequest(dto)).rejects.toThrow(
      ConflictException,
    );
  });

  it('rethrows unexpected errors', async () => {
    timeOffService.createRequest.mockRejectedValue(new Error('Unexpected'));

    await expect(controller.createRequest(dto)).rejects.toThrow('Unexpected');
  });

  it('rethrows non-Error failures as-is', async () => {
    timeOffService.createRequest.mockRejectedValue('service unavailable');

    await expect(controller.createRequest(dto)).rejects.toBe(
      'service unavailable',
    );
  });
});
