import { Injectable, Logger } from '@nestjs/common';

import {
  GameAdapterRequest,
  GameAdapterResponse,
  IGameClientAdapter,
} from '../../../application/boundaries/game-client-adapter.interface';

@Injectable()
export class WtfGameClientAdapter implements IGameClientAdapter {
  private readonly _logger = new Logger(WtfGameClientAdapter.name);

  validateRequest(
    headers: Record<string, string>,
    data: unknown,
  ): Promise<void> {
    this._logger.verbose(
      `validateRequest for WTF Game Adapter; ${JSON.stringify(data)}`,
    );
    return Promise.resolve();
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
