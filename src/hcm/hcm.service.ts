import { Injectable } from '@nestjs/common';

type HcmSuccess<T> = {
  success: true;
  data: T;
};

type HcmFailure = {
  success: false;
  error: string;
};

export type ApplyTimeOffResult =
  | HcmSuccess<{
      employeeId: string;
      locationId: string;
      days: number;
    }>
  | HcmFailure;

export type GetBalancesBatchResult =
  | HcmSuccess<
      Array<{
        employeeId: string;
        locationId: string;
        balanceDays: number;
        updatedAt?: string;
      }>
    >
  | HcmFailure;

@Injectable()
export class HcmService {
  private readonly baseUrl =
    process.env.HCM_BASE_URL ?? 'http://127.0.0.1:4000';
  private readonly timeoutMs = 2000;

  async applyTimeOff(
    employeeId: string,
    locationId: string,
    days: number,
  ): Promise<ApplyTimeOffResult> {
    const result = await this.requestWithRetry<{
      employeeId: string;
      locationId: string;
      days: number;
    }>('/apply-timeoff', {
      method: 'POST',
      body: JSON.stringify({ employeeId, locationId, days }),
    });

    if (!result.success) {
      return result;
    }

    return {
      success: true,
      data: result.data,
    };
  }

  async getBalancesBatch(): Promise<GetBalancesBatchResult> {
    const result = await this.requestWithRetry<
      Array<{
        employeeId: string;
        locationId: string;
        balanceDays: number;
        updatedAt?: string;
      }>
    >('/balances', {
      method: 'GET',
    });

    return result;
  }

  private async requestWithRetry<T>(
    path: string,
    init: RequestInit,
  ): Promise<HcmSuccess<T> | HcmFailure> {
    let lastError = 'Unknown error';

    for (let attempt = 0; attempt < 2; attempt += 1) {
      const result = await this.request<T>(path, init);

      if (result.success) {
        return result;
      }

      lastError = result.error;
    }

    return {
      success: false,
      error: lastError,
    };
  }

  private async request<T>(
    path: string,
    init: RequestInit,
  ): Promise<HcmSuccess<T> | HcmFailure> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const response = await fetch(`${this.baseUrl}${path}`, {
        ...init,
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          ...(init.headers ?? {}),
        },
        signal: controller.signal,
      });

      const payload = (await response.json()) as
        | T
        | { success: boolean; data?: T; error?: string };

      if (!response.ok) {
        return {
          success: false,
          error:
            typeof payload === 'object' &&
            payload !== null &&
            'error' in payload &&
            typeof payload.error === 'string'
              ? payload.error
              : `HCM request failed with status ${response.status}`,
        };
      }

      if (
        typeof payload === 'object' &&
        payload !== null &&
        'success' in payload
      ) {
        if (!payload.success) {
          return {
            success: false,
            error: payload.error ?? 'Unknown HCM error',
          };
        }

        return {
          success: true,
          data: payload.data as T,
        };
      }

      return {
        success: true,
        data: payload,
      };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unknown request error';

      return {
        success: false,
        error: message,
      };
    } finally {
      clearTimeout(timeout);
    }
  }
}
