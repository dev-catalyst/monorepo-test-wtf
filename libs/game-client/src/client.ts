import { Fetcher } from './fetcher';
import { AuthenticateResponse, GameClientError } from './types';

export interface GameOptions {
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
  private readonly options: GameOptions;
  private readonly fetcher: Fetcher;

  constructor(options: GameOptions) {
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

    return response;
  }
}
