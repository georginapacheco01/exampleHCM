import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { HcmService } from './hcm.service';

@ApiTags('HCM')
@Controller('hcm')
export class HcmController {
  constructor(private readonly hcmService: HcmService) {}
}
