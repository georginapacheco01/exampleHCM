import { SyncController } from '../../../src/sync/sync.controller';
import { SyncService } from '../../../src/sync/sync.service';

describe('SyncController', () => {
  let controller: SyncController;
  let syncService: jest.Mocked<Pick<SyncService, 'syncBalances'>>;

  beforeEach(() => {
    syncService = {
      syncBalances: jest.fn(),
    };

    controller = new SyncController(syncService as SyncService);
  });

  it('returns sync results wrapped in a data object', async () => {
    syncService.syncBalances.mockResolvedValue({
      updatedRecords: 3,
    });

    await expect(controller.syncBatch()).resolves.toEqual({
      data: {
        updatedRecords: 3,
      },
    });
  });

  it('rethrows sync service errors', async () => {
    syncService.syncBalances.mockRejectedValue(new Error('HCM unavailable'));

    await expect(controller.syncBatch()).rejects.toThrow('HCM unavailable');
  });
});
