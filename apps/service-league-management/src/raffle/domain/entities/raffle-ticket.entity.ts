export type RaffleTicketStatus = 'pending' | 'sent' | 'failed';

export class RaffleTicket {
  private readonly _id: string;
  private readonly _playerId: string;
  private readonly _raceId: string;
  private readonly _tickets: number;
  private readonly _status: RaffleTicketStatus = 'pending';
  private readonly _transactionId: string;
  private readonly _createdAt: Date;
  private readonly _updatedAt: Date | null = null;

  constructor({
    id,
    playerId,
    raceId,
    tickets,
    status,
    transactionId,
    createdAt,
    updatedAt,
  }: {
    id: string;
    playerId: string;
    raceId: string;
    tickets: number;
    status?: RaffleTicketStatus;
    transactionId: string;
    createdAt?: Date;
    updatedAt?: Date | null;
  }) {
    this._id = id;
    this._playerId = playerId;
    this._raceId = raceId;
    this._tickets = tickets;
    if (status) {
      this._status = status;
    }
    this._transactionId = transactionId;
    this._createdAt = createdAt ?? new Date();
    if (updatedAt !== undefined) {
      this._updatedAt = updatedAt;
    }
  }

  get id(): string {
    return this._id;
  }

  get playerId(): string {
    return this._playerId;
  }

  get raceId(): string {
    return this._raceId;
  }

  get tickets(): number {
    return this._tickets;
  }

  get status(): RaffleTicketStatus {
    return this._status;
  }

  get transactionId(): string {
    return this._transactionId;
  }

  get createdAt(): Date {
    return this._createdAt;
  }

  get updatedAt(): Date | null {
    return this._updatedAt;
  }
}
