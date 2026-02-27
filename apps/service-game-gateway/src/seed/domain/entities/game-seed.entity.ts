export class GameSeed {
  private readonly _id!: string;
  private readonly _playerId: string;
  private readonly _merchantId: string | null;
  private readonly _serverSeed: string;
  private readonly _serverSeedHash: string;
  private readonly _clientSeed: string;
  private readonly _nonce: number = 0;
  private readonly _isActive: boolean = true;
  private readonly _revealedAt: Date | null = null;
  private readonly _createdAt: Date | null = null;

  constructor({
    id,
    playerId,
    merchantId,
    serverSeed,
    serverSeedHash,
    clientSeed,
    nonce,
    isActive,
    revealedAt,
    createdAt,
  }: {
    id?: string;
    playerId: string;
    merchantId?: string | null;
    serverSeed: string;
    serverSeedHash: string;
    clientSeed: string;
    nonce?: number;
    isActive?: boolean;
    revealedAt?: Date | null;
    createdAt?: Date | null;
  }) {
    if (id) {
      this._id = id;
    }
    this._playerId = playerId;
    this._merchantId = merchantId ?? null;
    this._serverSeed = serverSeed;
    this._serverSeedHash = serverSeedHash;
    this._clientSeed = clientSeed;
    if (nonce !== undefined) {
      this._nonce = nonce;
    }
    if (isActive !== undefined) {
      this._isActive = isActive;
    }
    if (revealedAt !== undefined) {
      this._revealedAt = revealedAt;
    }
    if (createdAt !== undefined) {
      this._createdAt = createdAt;
    }
  }

  get id(): string {
    return this._id;
  }

  get playerId(): string {
    return this._playerId;
  }

  get merchantId(): string | null {
    return this._merchantId;
  }

  get serverSeed(): string {
    return this._serverSeed;
  }

  get serverSeedHash(): string {
    return this._serverSeedHash;
  }

  get clientSeed(): string {
    return this._clientSeed;
  }

  get nonce(): number {
    return this._nonce;
  }

  get isActive(): boolean {
    return this._isActive;
  }

  get revealedAt(): Date | null {
    return this._revealedAt;
  }

  get createdAt(): Date | null {
    return this._createdAt;
  }
}
