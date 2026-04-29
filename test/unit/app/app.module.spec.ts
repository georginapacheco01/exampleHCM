import { MODULE_METADATA } from '@nestjs/common/constants';
import { AppController } from '../../../src/app.controller';
import { AppModule } from '../../../src/app.module';
import { AppService } from '../../../src/app.service';
import { BalanceModule } from '../../../src/balance/balance.module';
import { HcmModule } from '../../../src/hcm/hcm.module';
import { SyncModule } from '../../../src/sync/sync.module';
import { TimeOffModule } from '../../../src/time-off/time-off.module';

describe('AppModule', () => {
  it('registers feature modules, controller, and provider', () => {
    const imports = Reflect.getMetadata(MODULE_METADATA.IMPORTS, AppModule);
    const controllers = Reflect.getMetadata(
      MODULE_METADATA.CONTROLLERS,
      AppModule,
    );
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, AppModule);

    expect(imports).toEqual(
      expect.arrayContaining([
        BalanceModule,
        TimeOffModule,
        HcmModule,
        SyncModule,
      ]),
    );
    expect(controllers).toContain(AppController);
    expect(providers).toContain(AppService);
  });
});
