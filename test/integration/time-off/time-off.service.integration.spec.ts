import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule, getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BalanceService } from '../../../src/balance/balance.service';
import { Balance } from '../../../src/entities/balance.entity';
import { HcmService } from '../../../src/hcm/hcm.service';
import {
  TimeOffRequest,
  TimeOffRequestStatus,
} from '../../../src/entities/time-off-request.entity';
import { CreateTimeOffRequestDto } from '../../../src/time-off/dto/create-time-off-request.dto';
import { TimeOffService } from '../../../src/time-off/time-off.service';

describe('TimeOffService Integration', () => {
  let moduleRef: TestingModule;
  let timeOffService: TimeOffService;
  let balanceRepository: Repository<Balance>;
  let timeOffRequestRepository: Repository<TimeOffRequest>;
  let hcmService: { applyTimeOff: jest.Mock };

  const dto: CreateTimeOffRequestDto = {
    employeeId: 'E1',
    locationId: 'L1',
    days: 2,
  };

  beforeEach(async () => {
    hcmService = {
      applyTimeOff: jest.fn(),
    };

    moduleRef = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot({
          type: 'sqlite',
          database: ':memory:',
          entities: [Balance, TimeOffRequest],
          synchronize: true,
          dropSchema: true,
        }),
        TypeOrmModule.forFeature([Balance, TimeOffRequest]),
      ],
      providers: [
        BalanceService,
        TimeOffService,
        {
          provide: HcmService,
          useValue: hcmService,
        },
      ],
    }).compile();

    timeOffService = moduleRef.get(TimeOffService);
    balanceRepository = moduleRef.get(getRepositoryToken(Balance));
    timeOffRequestRepository = moduleRef.get(
      getRepositoryToken(TimeOffRequest),
    );

    await balanceRepository.save({
      employeeId: 'E1',
      locationId: 'L1',
      balanceDays: 10,
    });
  });

  afterEach(async () => {
    await moduleRef.close();
  });

  it('completes the full request flow and updates balance correctly', async () => {
    hcmService.applyTimeOff.mockResolvedValue({
      success: true,
      data: {
        employeeId: dto.employeeId,
        locationId: dto.locationId,
        days: dto.days,
      },
    });

    const result = await timeOffService.createRequest(dto);

    const updatedBalance = await balanceRepository.findOne({
      where: {
        employeeId: dto.employeeId,
        locationId: dto.locationId,
      },
    });

    const savedRequest = await timeOffRequestRepository.findOne({
      where: { id: result.id },
    });

    expect(result.status).toBe(TimeOffRequestStatus.APPROVED);
    expect(updatedBalance?.balanceDays).toBe(8);
    expect(savedRequest?.status).toBe(TimeOffRequestStatus.APPROVED);
    expect(savedRequest?.days).toBe(2);
    expect(hcmService.applyTimeOff).toHaveBeenCalledWith('E1', 'L1', 2);
  });

  it('does not deduct balance when the HCM request fails', async () => {
    hcmService.applyTimeOff.mockResolvedValue({
      success: false,
      error: 'HCM unavailable',
    });

    const result = await timeOffService.createRequest(dto);

    const updatedBalance = await balanceRepository.findOne({
      where: {
        employeeId: dto.employeeId,
        locationId: dto.locationId,
      },
    });

    const savedRequest = await timeOffRequestRepository.findOne({
      where: { id: result.id },
    });

    expect(result.status).toBe(TimeOffRequestStatus.FAILED);
    expect(updatedBalance?.balanceDays).toBe(10);
    expect(savedRequest?.status).toBe(TimeOffRequestStatus.FAILED);
  });
});
