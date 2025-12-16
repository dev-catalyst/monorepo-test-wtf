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

  constructor(options: GameOptions) {
    this.options = options;
  }

  //TODO: implement actual authentication logic
  async authenticate(): Promise<any> {
    console.log(
      `Authenticating with hash: ${this.options.hash} at URL: ${this.options.url}`,
    );
    return Promise.resolve();
  }
}
