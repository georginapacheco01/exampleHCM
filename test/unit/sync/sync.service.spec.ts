import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule, getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BalanceService } from '../../../src/balance/balance.service';
import { Balance } from '../../../src/entities/balance.entity';
import { HcmService } from '../../../src/hcm/hcm.service';
import { SyncService } from '../../../src/sync/sync.service';

describe('SyncService', () => {
  let moduleRef: TestingModule;
  let syncService: SyncService;
  let balanceRepository: Repository<Balance>;
  let hcmService: { getBalancesBatch: jest.Mock };

  beforeEach(async () => {
    hcmService = {
      getBalancesBatch: jest.fn(),
    };

    moduleRef = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot({
          type: 'sqlite',
          database: ':memory:',
          entities: [Balance],
          synchronize: true,
          dropSchema: true,
        }),
        TypeOrmModule.forFeature([Balance]),
      ],
      providers: [
        BalanceService,
        SyncService,
        {
          provide: HcmService,
          useValue: hcmService,
        },
      ],
    }).compile();

    syncService = moduleRef.get(SyncService);
    balanceRepository = moduleRef.get(getRepositoryToken(Balance));
  });

  afterEach(async () => {
    await moduleRef.close();
  });

  it('batch updates existing balances', async () => {
    await balanceRepository.save({
      employeeId: 'E1',
      locationId: 'L1',
      balanceDays: 10,
    });

    hcmService.getBalancesBatch.mockResolvedValue({
      success: true,
      data: [
        {
          employeeId: 'E1',
          locationId: 'L1',
          balanceDays: 7,
        },
      ],
    });

    const result = await syncService.syncBalances();

    const updatedBalance = await balanceRepository.findOne({
      where: { employeeId: 'E1', locationId: 'L1' },
    });

    expect(result).toEqual({ updatedRecords: 1 });
    expect(updatedBalance?.balanceDays).toBe(7);
  });

  it('inserts new balances when they do not exist locally', async () => {
    hcmService.getBalancesBatch.mockResolvedValue({
      success: true,
      data: [
        {
          employeeId: 'E2',
          locationId: 'L2',
          balanceDays: 12,
        },
      ],
    });

    const result = await syncService.syncBalances();

    const insertedBalance = await balanceRepository.findOne({
      where: { employeeId: 'E2', locationId: 'L2' },
    });

    expect(result).toEqual({ updatedRecords: 1 });
    expect(insertedBalance).toMatchObject({
      employeeId: 'E2',
      locationId: 'L2',
      balanceDays: 12,
    });
  });

  it('overwrites existing balances with HCM values', async () => {
    await balanceRepository.save([
      {
        employeeId: 'E1',
        locationId: 'L1',
        balanceDays: 20,
      },
      {
        employeeId: 'E2',
        locationId: 'L1',
        balanceDays: 3,
      },
    ]);

    hcmService.getBalancesBatch.mockResolvedValue({
      success: true,
      data: [
        {
          employeeId: 'E1',
          locationId: 'L1',
          balanceDays: 5,
        },
        {
          employeeId: 'E2',
          locationId: 'L1',
          balanceDays: 9,
        },
      ],
    });

    const result = await syncService.syncBalances();

    const balances = await balanceRepository.find({
      order: {
        employeeId: 'ASC',
        locationId: 'ASC',
      },
    });

    expect(result).toEqual({ updatedRecords: 2 });
    expect(balances).toMatchObject([
      {
        employeeId: 'E1',
        locationId: 'L1',
        balanceDays: 5,
      },
      {
        employeeId: 'E2',
        locationId: 'L1',
        balanceDays: 9,
      },
    ]);
  });

  it('returns zero updated records when HCM returns an empty batch', async () => {
    hcmService.getBalancesBatch.mockResolvedValue({
      success: true,
      data: [],
    });

    const result = await syncService.syncBalances();
    const balances = await balanceRepository.find();

    expect(result).toEqual({ updatedRecords: 0 });
    expect(balances).toEqual([]);
  });

  it('throws when HCM returns a failed batch response', async () => {
    hcmService.getBalancesBatch.mockResolvedValue({
      success: false,
      error: 'HCM unavailable',
    });

    await expect(syncService.syncBalances()).rejects.toThrow('HCM unavailable');
  });
});
