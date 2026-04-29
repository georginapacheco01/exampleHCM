import { Injectable, Logger } from '@nestjs/common';
import { BalanceService } from '../balance/balance.service';
import { HcmService } from '../hcm/hcm.service';

@Injectable()
export class SyncService {
  private readonly logger = new Logger(SyncService.name);

  constructor(
    private readonly hcmService: HcmService,
    private readonly balanceService: BalanceService,
  ) {}

  async syncBalances() {
    const result = await this.hcmService.getBalancesBatch();

    if (!result.success) {
      throw new Error(result.error);
    }

    for (const balance of result.data) {
      await this.balanceService.upsertBalance(
        balance.employeeId,
        balance.locationId,
        balance.balanceDays,
      );
    }

    this.logger.log(`Synced ${result.data.length} balance records`);

    return {
      updatedRecords: result.data.length,
    };
  }
}
