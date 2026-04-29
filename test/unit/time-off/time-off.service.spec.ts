import { DataSource, EntityManager } from 'typeorm';
import { Balance } from '../../../src/entities/balance.entity';
import {
  TimeOffRequest,
  TimeOffRequestStatus,
} from '../../../src/entities/time-off-request.entity';
import { HcmService } from '../../../src/hcm/hcm.service';
import { CreateTimeOffRequestDto } from '../../../src/time-off/dto/create-time-off-request.dto';
import { TimeOffService } from '../../../src/time-off/time-off.service';

describe('TimeOffService', () => {
  const dto: CreateTimeOffRequestDto = {
    employeeId: 'E1',
    locationId: 'L1',
    days: 2,
  };

  let service: TimeOffService;
  let balances: Map<string, Balance>;
  let requests: TimeOffRequest[];
  let requestId: number;
  let hcmService: jest.Mocked<Pick<HcmService, 'applyTimeOff'>>;
  let dataSource: Pick<DataSource, 'transaction'>;
  let timeOffRequestRepository: {
    save: jest.Mock;
  };

  const getBalanceKey = (employeeId: string, locationId: string) =>
    `${employeeId}:${locationId}`;

  beforeEach(() => {
    balances = new Map<string, Balance>([
      [
        getBalanceKey('E1', 'L1'),
        {
          employeeId: 'E1',
          locationId: 'L1',
          balanceDays: 10,
          updatedAt: new Date(),
        },
      ],
    ]);

    requests = [];
    requestId = 1;

    const balanceRepository = {
      findOne: jest.fn(
        ({ where }: { where: { employeeId: string; locationId: string } }) =>
          balances.get(getBalanceKey(where.employeeId, where.locationId)) ??
          null,
      ),
      save: jest.fn((balance: Balance) => {
        balance.updatedAt = new Date();
        balances.set(
          getBalanceKey(balance.employeeId, balance.locationId ?? ''),
          balance,
        );
        return balance;
      }),
    };

    const requestRepository = {
      create: jest.fn((partial: Partial<TimeOffRequest>) => partial),
      save: jest.fn((request: Partial<TimeOffRequest>) => {
        const savedRequest: TimeOffRequest = {
          id: request.id ?? `request-${requestId++}`,
          employeeId: request.employeeId!,
          locationId: request.locationId!,
          days: request.days!,
          status: request.status!,
          createdAt: request.createdAt ?? new Date(),
          updatedAt: new Date(),
        };

        const existingIndex = requests.findIndex(
          (currentRequest) => currentRequest.id === savedRequest.id,
        );

        if (existingIndex >= 0) {
          requests[existingIndex] = savedRequest;
        } else {
          requests.push(savedRequest);
        }

        return savedRequest;
      }),
    };

    const manager = {
      getRepository: jest.fn((entity) => {
        if (entity === Balance) {
          return balanceRepository;
        }

        if (entity === TimeOffRequest) {
          return requestRepository;
        }

        throw new Error('Unknown repository');
      }),
    };

    dataSource = {
      transaction: jest.fn(
        async <T>(
          first: string | ((entityManager: EntityManager) => Promise<T> | T),
          second?: (entityManager: EntityManager) => Promise<T> | T,
        ) => {
          const callback = typeof first === 'function' ? first : second;

          if (!callback) {
            throw new Error('Transaction callback is required');
          }

          return callback(manager as unknown as EntityManager);
        },
      ),
    };

    hcmService = {
      applyTimeOff: jest.fn(),
    };

    timeOffRequestRepository = {
      save: jest.fn((request: Partial<TimeOffRequest>) =>
        requestRepository.save(request),
      ),
    };

    service = new TimeOffService(
      dataSource as DataSource,
      hcmService as unknown as HcmService,
      timeOffRequestRepository as never,
    );
  });

  it('creates and approves a request when balance is sufficient and HCM succeeds', async () => {
    hcmService.applyTimeOff.mockResolvedValue({
      success: true,
      data: {
        employeeId: dto.employeeId,
        locationId: dto.locationId,
        days: dto.days,
      },
    });

    const result = await service.createRequest(dto);

    expect(result.status).toBe(TimeOffRequestStatus.APPROVED);
    expect(result.employeeId).toBe(dto.employeeId);
    expect(result.locationId).toBe(dto.locationId);
    expect(result.days).toBe(dto.days);
    expect(
      balances.get(getBalanceKey(dto.employeeId, dto.locationId))?.balanceDays,
    ).toBe(8);
    expect(hcmService.applyTimeOff).toHaveBeenCalledWith('E1', 'L1', 2);
    expect(requests).toHaveLength(1);
  });

  it('throws when the local balance is insufficient', async () => {
    balances.set(getBalanceKey(dto.employeeId, dto.locationId), {
      employeeId: dto.employeeId,
      locationId: dto.locationId,
      balanceDays: 1,
      updatedAt: new Date(),
    });

    await expect(service.createRequest(dto)).rejects.toThrow(
      'Insufficient balance',
    );

    expect(hcmService.applyTimeOff).not.toHaveBeenCalled();
    expect(requests).toHaveLength(0);
  });

  it('marks the request as FAILED when HCM rejects the request', async () => {
    hcmService.applyTimeOff.mockResolvedValue({
      success: false,
      error: 'Insufficient balance in HCM',
    });

    const result = await service.createRequest(dto);

    expect(result.status).toBe(TimeOffRequestStatus.FAILED);
    expect(
      balances.get(getBalanceKey(dto.employeeId, dto.locationId))?.balanceDays,
    ).toBe(10);
    expect(timeOffRequestRepository.save).toHaveBeenCalledTimes(1);
    expect(requests).toHaveLength(1);
  });

  it('approves the request when HCM retry eventually succeeds', async () => {
    hcmService.applyTimeOff.mockResolvedValue({
      success: true,
      data: {
        employeeId: dto.employeeId,
        locationId: dto.locationId,
        days: dto.days,
      },
    });

    const result = await service.createRequest(dto);

    expect(result.status).toBe(TimeOffRequestStatus.APPROVED);
    expect(
      balances.get(getBalanceKey(dto.employeeId, dto.locationId))?.balanceDays,
    ).toBe(8);
    expect(hcmService.applyTimeOff).toHaveBeenCalledTimes(1);
  });

  it('marks the request as FAILED when HCM retry also fails', async () => {
    hcmService.applyTimeOff.mockResolvedValue({
      success: false,
      error: 'HCM timeout after retry',
    });

    const result = await service.createRequest(dto);

    expect(result.status).toBe(TimeOffRequestStatus.FAILED);
    expect(result.id).toBe('request-1');
    expect(
      balances.get(getBalanceKey(dto.employeeId, dto.locationId))?.balanceDays,
    ).toBe(10);
    expect(hcmService.applyTimeOff).toHaveBeenCalledTimes(1);
  });

  it('throws if balance is no longer sufficient during the final transaction', async () => {
    let transactionCount = 0;

    dataSource.transaction = jest.fn(
      async <T>(
        first: string | ((entityManager: EntityManager) => Promise<T> | T),
        second?: (entityManager: EntityManager) => Promise<T> | T,
      ) => {
        const callback = typeof first === 'function' ? first : second;

        if (!callback) {
          throw new Error('Transaction callback is required');
        }

        transactionCount += 1;

        if (transactionCount === 2) {
          balances.set(getBalanceKey(dto.employeeId, dto.locationId), {
            employeeId: dto.employeeId,
            locationId: dto.locationId,
            balanceDays: 1,
            updatedAt: new Date(),
          });
        }

        return callback({
          getRepository: (entity: unknown) => {
            if (entity === Balance) {
              return {
                findOne: ({
                  where,
                }: {
                  where: { employeeId: string; locationId: string };
                }) =>
                  balances.get(
                    getBalanceKey(where.employeeId, where.locationId),
                  ) ?? null,
                save: (balance: Balance) => {
                  balances.set(
                    getBalanceKey(balance.employeeId, balance.locationId ?? ''),
                    balance,
                  );
                  return balance;
                },
              };
            }

            return {
              create: (partial: Partial<TimeOffRequest>) => partial,
              save: (request: Partial<TimeOffRequest>) => {
                const savedRequest: TimeOffRequest = {
                  id: request.id ?? `request-${requestId++}`,
                  employeeId: request.employeeId!,
                  locationId: request.locationId!,
                  days: request.days!,
                  status: request.status!,
                  createdAt: request.createdAt ?? new Date(),
                  updatedAt: new Date(),
                };

                const existingIndex = requests.findIndex(
                  (currentRequest) => currentRequest.id === savedRequest.id,
                );

                if (existingIndex >= 0) {
                  requests[existingIndex] = savedRequest;
                } else {
                  requests.push(savedRequest);
                }

                return savedRequest;
              },
            };
          },
        } as unknown as EntityManager);
      },
    );

    hcmService.applyTimeOff.mockResolvedValue({
      success: true,
      data: {
        employeeId: dto.employeeId,
        locationId: dto.locationId,
        days: dto.days,
      },
    });

    await expect(service.createRequest(dto)).rejects.toThrow(
      'Insufficient balance',
    );
    expect(hcmService.applyTimeOff).toHaveBeenCalledTimes(1);
  });
});
