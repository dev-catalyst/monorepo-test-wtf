import { type RiskLevelBetLimits } from '@wtfstudios/common';

import { Fetcher } from './fetcher';
import {
  AuthenticateResponse,
  EndRoundRequest,
  EndRoundResponse,
  GameClientError,
  GetBalanceResponse,
  PlaceBetRequest,
  PlaceBetResponse,
  TrackEventRequest,
  TrackEventResponse,
} from './types';

export interface GameClientOptions {
  hash: string;
  url: string;
}

/**
 * GameClient - Basic client for communicating with Remote Gaming Server (service-game-gateway)
 *
 * Usage:
 *   const client = new GameClient({ hash: 'string'; url: 'https://api.example.com' });
 *   await client.authenticate();
 */
export class GameClient {
  private readonly options: GameClientOptions;
  private readonly fetcher: Fetcher;
  private _betLimits: RiskLevelBetLimits | null = null;

  constructor(options: GameClientOptions) {
    if (!options.hash) {
      throw new GameClientError('Session hash is required');
    }
    if (!options.url) {
      throw new GameClientError('RGS URL is required');
    }

    this.options = options;
    this.fetcher = new Fetcher(options.url);
  }

  /**
   * Authenticate session with the RGS
   *
   * Validates the encrypted session hash and returns decoded session details.
   * This should be called once when the game loads.
   *
   * @returns Promise resolving to session details (currency, game_id, player_id, etc.)
   * @throws GameClientError if authentication fails
   */
  async authenticate(): Promise<AuthenticateResponse> {
    const response = await this.fetcher.post<AuthenticateResponse>(
      '/wallet/authenticate',
      { hash: this.options.hash },
    );

    if (response.bet_limits) {
      this._betLimits = response.bet_limits;
    }

    return response;
  }

  get betLimits(): RiskLevelBetLimits | null {
    return this._betLimits;
  }

  async placeBet(payload: PlaceBetRequest): Promise<PlaceBetResponse> {
    if (this._betLimits && payload.risk_level) {
      const riskLevel = payload.risk_level;
      const limits = this._betLimits[riskLevel];

      if (limits) {
        if (payload.amount < limits.min) {
          throw new GameClientError(
            `Bet amount ${payload.amount} is below minimum ${limits.min} for the risk level ${riskLevel}`,
          );
        }

        if (payload.amount > limits.max) {
          throw new GameClientError(
            `Bet amount ${payload.amount} exceeds maximum ${limits.max} for the risk level ${riskLevel}`,
          );
        }
      }
    }

    try {
      return await this.fetcher.post<PlaceBetResponse>('/wallet/play', {
        ...payload,
        hash: this.options.hash,
      });
    } catch (error) {
      if (error instanceof GameClientError) {
        throw error;
      }

      throw new GameClientError(
        error instanceof Error ? error.message : 'Place bet Error',
      );
    }
  }

  async endRound(payload: EndRoundRequest): Promise<EndRoundResponse> {
    try {
      return await this.fetcher.post<EndRoundResponse>('/wallet/end-round', {
        ...payload,
        hash: this.options.hash,
      });
    } catch (error) {
      if (error instanceof GameClientError) {
        throw error;
      }

      throw new GameClientError(
        error instanceof Error ? error.message : 'End round Error',
      );
    }
  }

  async getBalance(): Promise<GetBalanceResponse> {
    try {
      return await this.fetcher.get<GetBalanceResponse>('/wallet/balance', {
        hash: this.options.hash,
      });
    } catch (error) {
      if (error instanceof GameClientError) {
        throw error;
      }

      throw new GameClientError(
        error instanceof Error ? error.message : 'Get balance Error',
      );
    }
  }

  async trackEvent(payload: TrackEventRequest): Promise<TrackEventResponse> {
    try {
      return await this.fetcher.post<TrackEventResponse>('/wallet/event', {
        ...payload,
        hash: this.options.hash,
      });
    } catch (error) {
      if (error instanceof GameClientError) {
        throw error;
      }

      throw new GameClientError(
        error instanceof Error ? error.message : 'Track event Error',
      );
    }
  }
}
