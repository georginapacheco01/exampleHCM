import { HcmController } from '../../../src/hcm/hcm.controller';
import { HcmService } from '../../../src/hcm/hcm.service';

describe('HcmController', () => {
  let controller: HcmController;

  beforeEach(() => {
    controller = new HcmController({} as HcmService);
  });

  it('is defined', () => {
    expect(controller).toBeDefined();
  });
});
