import { EntityManager, Repository } from 'typeorm';
import { Balance } from '../../../src/entities/balance.entity';
import { BalanceService } from '../../../src/balance/balance.service';

describe('BalanceService', () => {
  let service: BalanceService;
  let balances: Map<string, Balance>;
  let repository: Partial<Repository<Balance>> & {
    manager: {
      transaction: jest.Mock;
    };
  };

  const getKey = (employeeId: string, locationId: string) =>
    `${employeeId}:${locationId}`;

  beforeEach(() => {
    balances = new Map<string, Balance>([
      [
        getKey('E1', 'L1'),
        {
          employeeId: 'E1',
          locationId: 'L1',
          balanceDays: 10,
          updatedAt: new Date(),
        },
      ],
      [
        getKey('E2', 'L1'),
        {
          employeeId: 'E2',
          locationId: 'L1',
          balanceDays: 5,
          updatedAt: new Date(),
        },
      ],
    ]);

    const transactionalRepository = {
      findOne: jest.fn(
        async ({
          where,
        }: {
          where: { employeeId: string; locationId: string };
        }) => balances.get(getKey(where.employeeId, where.locationId)) ?? null,
      ),
      save: jest.fn(async (balance: Balance) => {
        const updated = {
          ...balance,
          updatedAt: new Date(),
        };
        balances.set(getKey(updated.employeeId, updated.locationId), updated);
        return updated;
      }),
    };

    const manager = {
      getRepository: jest.fn(() => transactionalRepository),
    };

    repository = {
      find: jest.fn(async () =>
        Array.from(balances.values()).sort((left, right) =>
          `${left.employeeId}:${left.locationId}`.localeCompare(
            `${right.employeeId}:${right.locationId}`,
          ),
        ),
      ),
      findOne: jest.fn(
        async ({
          where,
        }: {
          where: { employeeId: string; locationId: string };
        }) => balances.get(getKey(where.employeeId, where.locationId)) ?? null,
      ),
      create: jest.fn((balance: Partial<Balance>) => balance as Balance),
      save: jest.fn(async (balance: Balance) => {
        const updated = {
          ...balance,
          updatedAt: new Date(),
        };
        balances.set(getKey(updated.employeeId, updated.locationId), updated);
        return updated;
      }),
      manager: {
        transaction: jest.fn(
          async <T>(
            callback: (entityManager: EntityManager) => Promise<T> | T,
          ) => callback(manager as EntityManager),
        ),
      },
    };

    service = new BalanceService(repository as Repository<Balance>);
  });

  it('returns all balances ordered by employee and location', async () => {
    const result = await service.getAllBalances();

    expect(
      result.map(({ employeeId, locationId }) => ({ employeeId, locationId })),
    ).toEqual([
      { employeeId: 'E1', locationId: 'L1' },
      { employeeId: 'E2', locationId: 'L1' },
    ]);
  });

  it('returns a single balance by employee and location', async () => {
    const result = await service.getBalance('E1', 'L1');

    expect(result).toMatchObject({
      employeeId: 'E1',
      locationId: 'L1',
      balanceDays: 10,
    });
  });

  it('deducts balance inside a transaction', async () => {
    const result = await service.deductBalance('E1', 'L1', 3);

    expect(result.balanceDays).toBe(7);
    expect(balances.get(getKey('E1', 'L1'))?.balanceDays).toBe(7);
    expect(repository.manager.transaction).toHaveBeenCalledTimes(1);
  });

  it('throws when balance is insufficient during deduction', async () => {
    await expect(service.deductBalance('E2', 'L1', 6)).rejects.toThrow(
      'Insufficient balance',
    );
  });

  it('upserts a balance by saving the created entity', async () => {
    const result = await service.upsertBalance('E3', 'L2', 12);

    expect(result).toMatchObject({
      employeeId: 'E3',
      locationId: 'L2',
      balanceDays: 12,
    });
    expect(balances.get(getKey('E3', 'L2'))?.balanceDays).toBe(12);
  });
});
