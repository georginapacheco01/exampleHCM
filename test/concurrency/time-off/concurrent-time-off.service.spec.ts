import { existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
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

describe('TimeOffService Concurrency', () => {
  let moduleRefA: TestingModule;
  let moduleRefB: TestingModule;
  let timeOffServiceA: TimeOffService;
  let timeOffServiceB: TimeOffService;
  let balanceRepository: Repository<Balance>;
  let timeOffRequestRepository: Repository<TimeOffRequest>;
  let dbPath: string;

  const dto: CreateTimeOffRequestDto = {
    employeeId: 'E1',
    locationId: 'L1',
    days: 2,
  };

  const createTestingModule = async (database: string) => {
    const hcmService = {
      applyTimeOff: jest.fn().mockResolvedValue({
        success: true,
        data: {
          employeeId: 'E1',
          locationId: 'L1',
          days: 2,
        },
      }),
    };

    return Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot({
          type: 'sqlite',
          database,
          entities: [Balance, TimeOffRequest],
          synchronize: true,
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
  };

  beforeEach(async () => {
    dbPath = join(
      tmpdir(),
      `timeoff-concurrency-${Date.now()}-${Math.random().toString(16).slice(2)}.sqlite`,
    );

    moduleRefA = await createTestingModule(dbPath);
    moduleRefB = await createTestingModule(dbPath);

    timeOffServiceA = moduleRefA.get(TimeOffService);
    timeOffServiceB = moduleRefB.get(TimeOffService);
    balanceRepository = moduleRefA.get(getRepositoryToken(Balance));
    timeOffRequestRepository = moduleRefA.get(
      getRepositoryToken(TimeOffRequest),
    );

    await balanceRepository.save({
      employeeId: 'E1',
      locationId: 'L1',
      balanceDays: 2,
    });
  });

  afterEach(async () => {
    await moduleRefA.close();
    await moduleRefB.close();

    if (existsSync(dbPath)) {
      rmSync(dbPath);
    }
  });

  it('allows only one of two concurrent requests to succeed', async () => {
    const [resultA, resultB] = await Promise.all([
      timeOffServiceA
        .createRequest(dto)
        .then((value) => ({ ok: true as const, value }))
        .catch((error: Error) => ({ ok: false as const, error })),
      timeOffServiceB
        .createRequest(dto)
        .then((value) => ({ ok: true as const, value }))
        .catch((error: Error) => ({ ok: false as const, error })),
    ]);

    const successfulResults = [resultA, resultB].filter(
      (result): result is { ok: true; value: TimeOffRequest } =>
        result.ok && result.value.status === TimeOffRequestStatus.APPROVED,
    );

    const failedResults = [resultA, resultB].filter(
      (
        result,
      ): result is
        | { ok: false; error: Error }
        | { ok: true; value: TimeOffRequest } =>
        !result.ok ||
        (result.ok && result.value.status === TimeOffRequestStatus.FAILED),
    );

    const finalBalance = await balanceRepository.findOne({
      where: {
        employeeId: dto.employeeId,
        locationId: dto.locationId,
      },
    });

    const savedRequests = await timeOffRequestRepository.find({
      order: {
        createdAt: 'ASC',
      },
    });

    expect(successfulResults).toHaveLength(1);
    expect(failedResults).toHaveLength(1);
    expect(finalBalance?.balanceDays).toBe(0);
    expect(savedRequests.length).toBeGreaterThanOrEqual(1);
    expect(savedRequests.length).toBeLessThanOrEqual(2);
    expect(
      savedRequests.filter(
        (request) => request.status === TimeOffRequestStatus.APPROVED,
      ),
    ).toHaveLength(1);
  });
});
