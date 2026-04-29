import { NotFoundException } from '@nestjs/common';
import { Balance } from '../../../src/entities/balance.entity';
import { BalanceController } from '../../../src/balance/balance.controller';
import { BalanceService } from '../../../src/balance/balance.service';

describe('BalanceController', () => {
  let controller: BalanceController;
  let balanceService: jest.Mocked<
    Pick<BalanceService, 'getAllBalances' | 'getBalance'>
  >;

  const balance: Balance = {
    employeeId: 'E1',
    locationId: 'L1',
    balanceDays: 8,
    updatedAt: new Date(),
  };

  beforeEach(() => {
    balanceService = {
      getAllBalances: jest.fn(),
      getBalance: jest.fn(),
    };

    controller = new BalanceController(
      balanceService as unknown as BalanceService,
    );
  });

  it('returns all balances wrapped in a data object', async () => {
    balanceService.getAllBalances.mockResolvedValue([balance]);

    await expect(controller.getAllBalances()).resolves.toEqual({
      data: [balance],
    });
  });

  it('returns a single balance wrapped in a data object', async () => {
    balanceService.getBalance.mockResolvedValue(balance);

    await expect(
      controller.getBalance({
        employeeId: 'E1',
        locationId: 'L1',
      }),
    ).resolves.toEqual({
      data: balance,
    });
  });

  it('throws NotFoundException when the balance does not exist', async () => {
    balanceService.getBalance.mockResolvedValue(null);

    await expect(
      controller.getBalance({
        employeeId: 'E9',
        locationId: 'L9',
      }),
    ).rejects.toThrow(NotFoundException);
  });
});
