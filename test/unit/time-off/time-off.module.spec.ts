import { MODULE_METADATA } from '@nestjs/common/constants';
import { HcmModule } from '../../../src/hcm/hcm.module';
import { TimeOffController } from '../../../src/time-off/time-off.controller';
import { TimeOffModule } from '../../../src/time-off/time-off.module';
import { TimeOffService } from '../../../src/time-off/time-off.service';

describe('TimeOffModule', () => {
  it('registers imports, controller, and provider', () => {
    const imports = Reflect.getMetadata(MODULE_METADATA.IMPORTS, TimeOffModule);
    const controllers = Reflect.getMetadata(
      MODULE_METADATA.CONTROLLERS,
      TimeOffModule,
    );
    const providers = Reflect.getMetadata(
      MODULE_METADATA.PROVIDERS,
      TimeOffModule,
    );
    const exportsList = Reflect.getMetadata(
      MODULE_METADATA.EXPORTS,
      TimeOffModule,
    );

    expect(imports).toContain(HcmModule);
    expect(controllers).toContain(TimeOffController);
    expect(providers).toContain(TimeOffService);
    expect(exportsList).toContain(TimeOffService);
  });
});
