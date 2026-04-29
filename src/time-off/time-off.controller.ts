import { Controller } from '@nestjs/common';
import { TimeOffService } from './time-off.service';
@Controller('time-off')
export class TimeOffController {
  constructor(private readonly timeOffService: TimeOffService) {}
}
