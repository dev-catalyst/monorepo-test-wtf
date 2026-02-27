import { GameRoundStatus } from '../enums/game-round.enum';

export class GameRound {
  private readonly _gameRoundId: string;
  private readonly _gameId: string;
  private readonly _merchantId: string;
  private readonly _sessionId: string;
  private readonly _playerId: string;
  private readonly _status: GameRoundStatus = GameRoundStatus.CREATED;
  private readonly _betAmount: number;
  private readonly _winAmount: number = 0;
  private readonly _prizePoolSeed: number;
  private readonly _jackpotPoolSeed: number;
  private readonly _jackpotAmount: number;
  // RNG Seed Data
  private readonly _seedId?: string;
  private readonly _serverSeed?: string;
  private readonly _serverSeedHash?: string;
  private readonly _clientSeed?: string;
  private readonly _nonce?: number;
  private readonly _resultHash?: string;
  // Game Result Metadata
  private readonly _gameDifficulty: object;
  private readonly _resultMeta: object;

  constructor(params: {
    gameRoundId: string;
    gameId: string;
    merchantId: string;
    sessionId: string;
    playerId: string;
    status?: GameRoundStatus;
    betAmount: number;
    winAmount?: number;
    prizePoolSeed?: number;
    jackpotPoolSeed?: number;
    jackpotAmount?: number;
    seedId?: string;
    serverSeed?: string;
    serverSeedHash?: string;
    clientSeed?: string;
    nonce?: number;
    resultHash?: string;
    gameDifficulty?: object;
    resultMeta?: object;
  }) {
    this._gameRoundId = params.gameRoundId;
    this._gameId = params.gameId;
    this._merchantId = params.merchantId;
    this._sessionId = params.sessionId;
    this._playerId = params.playerId;
    this._status = params.status ?? GameRoundStatus.CREATED;
    this._betAmount = params.betAmount;
    this._winAmount = params.winAmount ?? 0;
    this._prizePoolSeed = params.prizePoolSeed ?? 0;
    this._jackpotPoolSeed = params.jackpotPoolSeed ?? 0;
    this._jackpotAmount = params.jackpotAmount ?? 0;
    this._seedId = params.seedId;
    this._serverSeed = params.serverSeed;
    this._serverSeedHash = params.serverSeedHash;
    this._clientSeed = params.clientSeed;
    this._nonce = params.nonce;
    this._resultHash = params.resultHash;
    this._gameDifficulty = params.gameDifficulty ?? {};
    this._resultMeta = params.resultMeta ?? {};
  }

  get gameRoundId(): string {
    return this._gameRoundId;
  }

  get gameId(): string {
    return this._gameId;
  }

  get merchantId(): string {
    return this._merchantId;
  }

  get sessionId(): string {
    return this._sessionId;
  }

  get playerId(): string {
    return this._playerId;
  }

  get status(): GameRoundStatus {
    return this._status;
  }

  get betAmount(): number {
    return this._betAmount;
  }

  get winAmount(): number {
    return this._winAmount;
  }

  get prizePoolSeed(): number {
    return this._prizePoolSeed;
  }

  get jackpotPoolSeed(): number {
    return this._jackpotPoolSeed;
  }

  get jackpotAmount(): number {
    return this._jackpotAmount;
  }

  get seedId(): string | undefined {
    return this._seedId;
  }

  get serverSeed(): string | undefined {
    return this._serverSeed;
  }

  get serverSeedHash(): string | undefined {
    return this._serverSeedHash;
  }

  get clientSeed(): string | undefined {
    return this._clientSeed;
  }

  get nonce(): number | undefined {
    return this._nonce;
  }

  get resultHash(): string | undefined {
    return this._resultHash;
  }

  get gameDifficulty(): object {
    return this._gameDifficulty;
  }

  get resultMeta(): object {
    return this._resultMeta;
  }
}
