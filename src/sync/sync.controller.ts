import { Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { SyncService } from './sync.service';

@ApiTags('Synchronization')
@Controller('sync')
export class SyncController {
  constructor(private readonly syncService: SyncService) {}

  @Post('batch')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Synchronize balances from HCM into the local cache' })
  @ApiOkResponse({
    description: 'Batch sync completed successfully.',
    schema: {
      example: {
        data: {
          updatedRecords: 3,
        },
      },
    },
  })
  async syncBatch() {
    const result = await this.syncService.syncBalances();

    return {
      data: result,
    };
  }
}
