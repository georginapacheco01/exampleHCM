import { MODULE_METADATA } from '@nestjs/common/constants';
import { HcmController } from '../../../src/hcm/hcm.controller';
import { HcmModule } from '../../../src/hcm/hcm.module';
import { HcmService } from '../../../src/hcm/hcm.service';

describe('HcmModule', () => {
  it('registers its controller and provider', () => {
    const controllers = Reflect.getMetadata(
      MODULE_METADATA.CONTROLLERS,
      HcmModule,
    );
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, HcmModule);
    const exportsList = Reflect.getMetadata(MODULE_METADATA.EXPORTS, HcmModule);

    expect(controllers).toContain(HcmController);
    expect(providers).toContain(HcmService);
    expect(exportsList).toContain(HcmService);
  });
});
