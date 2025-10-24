import { Injectable, Logger } from '@nestjs/common';

import { ApiErrorCode, ValidationException } from '@wtfstudios/common';

import {
  GameAdapterRequest,
  GameAdapterResponse,
  IGameClientAdapter,
} from '../../../application/boundaries/game-client-adapter.interface';

@Injectable()
export class WtfGameClientAdapter implements IGameClientAdapter {
  private readonly _logger = new Logger(WtfGameClientAdapter.name);

  async validateRequest(
    headers: Record<string, string>,
    data: unknown,
  ): Promise<void> {
    this._logger.verbose(
      `validateRequest for WTF Game Adapter; ${JSON.stringify(data)}`,
    );

    // TODO: Implement authentication/authorization validation using data from headers

    if (!data || typeof data !== 'object') {
      throw new ValidationException('Invalid request data', [
        {
          field: 'data',
          message: 'Request data must be an object',
          code: ApiErrorCode.INVALID_REQUEST_FORMAT,
        },
      ]);
    }
  }

  transformRequest(request: { [key: string]: unknown }): GameAdapterRequest {
    this._logger.verbose(
      `transformRequest for WTF Game Adapter; ${JSON.stringify(request)}`,
    );

    return {} as GameAdapterRequest;
  }

  transformResponse(response: GameAdapterResponse): { [key: string]: unknown } {
    throw new Error(`Method not implemented. ${JSON.stringify(response)}`);
  }

  transformError(error: Error, details?: unknown): Error {
    throw new Error(
      `Method not implemented. ${JSON.stringify(error)}; ${JSON.stringify(details)}`,
    );
  }
}
