import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Balance } from '../entities/balance.entity';

@Injectable()
export class BalanceService {
  constructor(
    @InjectRepository(Balance)
    private readonly balanceRepository: Repository<Balance>,
  ) {}

  async getAllBalances(): Promise<Balance[]> {
    return this.balanceRepository.find({
      order: {
        employeeId: 'ASC',
        locationId: 'ASC',
      },
    });
  }

  async getBalance(
    employeeId: string,
    locationId: string,
  ): Promise<Balance | null> {
    return this.balanceRepository.findOne({
      where: { employeeId, locationId },
    });
  }

  async deductBalance(
    employeeId: string,
    locationId: string,
    days: number,
  ): Promise<Balance> {
    return this.balanceRepository.manager.transaction(
      async (transactionalEntityManager) => {
        const balanceRepository =
          transactionalEntityManager.getRepository(Balance);

        const balance = await balanceRepository.findOne({
          where: { employeeId, locationId },
        });

        if (!balance || balance.balanceDays < days) {
          throw new Error('Insufficient balance');
        }

        balance.balanceDays -= days;

        return balanceRepository.save(balance);
      },
    );
  }

  async upsertBalance(
    employeeId: string,
    locationId: string,
    balanceDays: number,
  ): Promise<Balance> {
    const balance = this.balanceRepository.create({
      employeeId,
      locationId,
      balanceDays,
    });

    return this.balanceRepository.save(balance);
  }
}
