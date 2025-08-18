export class Game {
  private readonly _gameId: string;

  constructor(gameId: string) {
    this._gameId = gameId;
  }

  get gameId(): string {
    return this._gameId;
  }
}
