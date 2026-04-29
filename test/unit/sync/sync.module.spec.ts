import { MODULE_METADATA } from '@nestjs/common/constants';
import { BalanceModule } from '../../../src/balance/balance.module';
import { HcmModule } from '../../../src/hcm/hcm.module';
import { SyncController } from '../../../src/sync/sync.controller';
import { SyncModule } from '../../../src/sync/sync.module';
import { SyncService } from '../../../src/sync/sync.service';

describe('SyncModule', () => {
  it('registers imports, controller, and provider', () => {
    const imports = Reflect.getMetadata(MODULE_METADATA.IMPORTS, SyncModule);
    const controllers = Reflect.getMetadata(
      MODULE_METADATA.CONTROLLERS,
      SyncModule,
    );
    const providers = Reflect.getMetadata(
      MODULE_METADATA.PROVIDERS,
      SyncModule,
    );
    const exportsList = Reflect.getMetadata(
      MODULE_METADATA.EXPORTS,
      SyncModule,
    );

    expect(imports).toEqual(expect.arrayContaining([BalanceModule, HcmModule]));
    expect(controllers).toContain(SyncController);
    expect(providers).toContain(SyncService);
    expect(exportsList).toContain(SyncService);
  });
});
