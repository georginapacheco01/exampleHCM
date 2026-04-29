import { MODULE_METADATA } from '@nestjs/common/constants';
import { BalanceController } from '../../../src/balance/balance.controller';
import { BalanceModule } from '../../../src/balance/balance.module';
import { BalanceService } from '../../../src/balance/balance.service';

describe('BalanceModule', () => {
  it('registers its controller and provider', () => {
    const controllers = Reflect.getMetadata(
      MODULE_METADATA.CONTROLLERS,
      BalanceModule,
    );
    const providers = Reflect.getMetadata(
      MODULE_METADATA.PROVIDERS,
      BalanceModule,
    );
    const exportsList = Reflect.getMetadata(
      MODULE_METADATA.EXPORTS,
      BalanceModule,
    );

    expect(controllers).toContain(BalanceController);
    expect(providers).toContain(BalanceService);
    expect(exportsList).toContain(BalanceService);
  });
});
