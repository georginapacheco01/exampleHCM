import {
  ApplyTimeOffResult,
  GetBalancesBatchResult,
  HcmService,
} from '../../../src/hcm/hcm.service';

describe('HcmService', () => {
  let service: HcmService;
  let fetchMock: jest.MockedFunction<typeof fetch>;

  beforeEach(() => {
    fetchMock = jest.fn() as jest.MockedFunction<typeof fetch>;
    global.fetch = fetchMock;
    service = new HcmService();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('applies time off successfully', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue({
        success: true,
        data: {
          employeeId: 'E1',
          locationId: 'L1',
          days: 2,
        },
      }),
    } as unknown as Response);

    const result = await service.applyTimeOff('E1', 'L1', 2);

    expect(result).toEqual<ApplyTimeOffResult>({
      success: true,
      data: {
        employeeId: 'E1',
        locationId: 'L1',
        days: 2,
      },
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      'http://127.0.0.1:4000/apply-timeoff',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          employeeId: 'E1',
          locationId: 'L1',
          days: 2,
        }),
      }),
    );
  });

  it('retries once and succeeds after an initial failure', async () => {
    fetchMock
      .mockRejectedValueOnce(new Error('socket hang up'))
      .mockResolvedValueOnce({
        ok: true,
        json: jest.fn().mockResolvedValue({
          success: true,
          data: {
            employeeId: 'E1',
            locationId: 'L1',
            days: 2,
          },
        }),
      } as unknown as Response);

    const result = await service.applyTimeOff('E1', 'L1', 2);

    expect(result.success).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('returns failure after retry is exhausted', async () => {
    fetchMock.mockRejectedValue(new Error('timeout'));

    const result = await service.applyTimeOff('E1', 'L1', 2);

    expect(result).toEqual<ApplyTimeOffResult>({
      success: false,
      error: 'timeout',
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('returns the HCM error message for non-ok responses', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 409,
      json: jest.fn().mockResolvedValue({
        success: false,
        error: 'Insufficient balance',
      }),
    } as unknown as Response);

    const result = await service.applyTimeOff('E1', 'L1', 2);

    expect(result).toEqual<ApplyTimeOffResult>({
      success: false,
      error: 'Insufficient balance',
    });
  });

  it('falls back to the HTTP status message when a non-ok response has no error field', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 503,
      json: jest.fn().mockResolvedValue({
        success: false,
      }),
    } as unknown as Response);

    const result = await service.applyTimeOff('E1', 'L1', 2);

    expect(result).toEqual<ApplyTimeOffResult>({
      success: false,
      error: 'HCM request failed with status 503',
    });
  });

  it('returns unknown HCM error when a wrapped success response is false without an error message', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue({
        success: false,
      }),
    } as unknown as Response);

    const result = await service.applyTimeOff('E1', 'L1', 2);

    expect(result).toEqual<ApplyTimeOffResult>({
      success: false,
      error: 'Unknown HCM error',
    });
  });

  it('gets balances batch from a wrapped response', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue({
        success: true,
        data: [
          {
            employeeId: 'E1',
            locationId: 'L1',
            balanceDays: 8,
            updatedAt: '2026-04-29T00:00:00.000Z',
          },
        ],
      }),
    } as unknown as Response);

    const result = await service.getBalancesBatch();

    expect(result).toEqual<GetBalancesBatchResult>({
      success: true,
      data: [
        {
          employeeId: 'E1',
          locationId: 'L1',
          balanceDays: 8,
          updatedAt: '2026-04-29T00:00:00.000Z',
        },
      ],
    });
    expect(fetchMock).toHaveBeenCalledWith(
      'http://127.0.0.1:4000/balances',
      expect.objectContaining({
        method: 'GET',
      }),
    );
  });

  it('gets balances batch from a raw array response', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue([
        {
          employeeId: 'E2',
          locationId: 'L2',
          balanceDays: 5,
        },
      ]),
    } as unknown as Response);

    const result = await service.getBalancesBatch();

    expect(result).toEqual<GetBalancesBatchResult>({
      success: true,
      data: [
        {
          employeeId: 'E2',
          locationId: 'L2',
          balanceDays: 5,
        },
      ],
    });
  });

  it('returns a generic message when the request throws a non-Error value', async () => {
    fetchMock.mockRejectedValue('network failure');

    const result = await service.getBalancesBatch();

    expect(result).toEqual<GetBalancesBatchResult>({
      success: false,
      error: 'Unknown request error',
    });
  });
});
