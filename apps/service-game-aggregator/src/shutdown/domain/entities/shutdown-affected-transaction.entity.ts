export class ShutdownAffectedTransaction {
  private readonly _id!: string;
  private readonly _shutdownId: string;
  private readonly _transactionId: string;
  private readonly _roundId?: string;
  private readonly _playerId: string;
  private readonly _merchantId: string;
  private readonly _sessionId: string;
  private readonly _action: string;
  private readonly _amount: number;
  private readonly _currency: string;
  private readonly _status: string;
  private readonly _details?: unknown;
  private readonly _createdAt: Date;

  constructor({
    id,
    shutdownId,
    transactionId,
    roundId,
    playerId,
    merchantId,
    sessionId,
    action,
    amount,
    currency,
    status,
    details,
    createdAt,
  }: {
    id?: string;
    shutdownId: string;
    transactionId: string;
    roundId?: string;
    playerId: string;
    merchantId: string;
    sessionId: string;
    action: string;
    amount: number;
    currency: string;
    status: string;
    details?: unknown;
    createdAt?: Date;
  }) {
    if (id) {
      this._id = id;
    }
    this._shutdownId = shutdownId;
    this._transactionId = transactionId;
    this._roundId = roundId;
    this._playerId = playerId;
    this._merchantId = merchantId;
    this._sessionId = sessionId;
    this._action = action;
    this._amount = amount;
    this._currency = currency;
    this._status = status;
    this._details = details;
    this._createdAt = createdAt ?? new Date();
  }

  get id(): string {
    return this._id;
  }

  get shutdownId(): string {
    return this._shutdownId;
  }

  get transactionId(): string {
    return this._transactionId;
  }

  get roundId(): string | undefined {
    return this._roundId;
  }

  get playerId(): string {
    return this._playerId;
  }

  get merchantId(): string {
    return this._merchantId;
  }

  get sessionId(): string {
    return this._sessionId;
  }

  get action(): string {
    return this._action;
  }

  get amount(): number {
    return this._amount;
  }

  get currency(): string {
    return this._currency;
  }

  get status(): string {
    return this._status;
  }

  get details(): unknown {
    return this._details;
  }

  get createdAt(): Date {
    return this._createdAt;
  }
}
