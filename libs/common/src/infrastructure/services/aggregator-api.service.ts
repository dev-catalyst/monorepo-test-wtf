import { BadRequestException, Injectable, Logger } from '@nestjs/common';

import axios, { AxiosError } from 'axios';

import {
  AggregatorCommonResponse,
  AggregatorRequest,
  AggregatorResponse,
  ApiErrorCode,
  ValidationException,
} from '../../index';

/* ===================== SERVICE ===================== */

@Injectable()
export class AggregatorAPIService {
  private readonly logger = new Logger(AggregatorAPIService.name);

  private readonly baseUrl =
    process.env.GAME_AGGREGATOR_URL ??
    'http://localhost:1180/api/transactions/WTF';

  async call<T extends AggregatorResponse = AggregatorResponse>(
    payload: AggregatorRequest,
  ): Promise<T> {
    try {
      const { data } = await axios.post<AggregatorResponse>(
        this.baseUrl,
        payload,
        { timeout: 5000 },
      );

      if (!data) {
        throw new BadRequestException('Aggregator did not respond');
      }

      if (data.status === 'error') {
        this.throwAggregatorError(data);
      }

      // success path
      return data as T;
    } catch (err) {
      this.logger.error('Aggregator call failed', err);

      if (axios.isAxiosError(err)) {
        this.handleAxiosError(err);
      }

      throw err;
    }
  }

  /* ===================== ERROR HANDLING ===================== */

  /** 200 OK but status=error */
  private throwAggregatorError(response: AggregatorCommonResponse): never {
    throw new ValidationException(
      response.error_description || 'Aggregator error',
      [
        {
          field: 'aggregator',
          message:
            response.error_description || 'Aggregator rejected the request',
          code: response.error_code as ApiErrorCode,
        },
      ],
    );
  }

  /** Non-2xx HTTP errors */
  private handleAxiosError(err: AxiosError<AggregatorCommonResponse>): never {
    if (!err.response || !err.response.data) {
      throw new BadRequestException('Aggregator not reachable');
    }

    const data = err.response.data;

    throw new ValidationException(
      data.error_description || 'Aggregator request failed',
      [
        {
          field: 'aggregator',
          message: data.error_description || 'Aggregator request failed',
          code: data.error_code as ApiErrorCode,
        },
      ],
    );
  }
}
