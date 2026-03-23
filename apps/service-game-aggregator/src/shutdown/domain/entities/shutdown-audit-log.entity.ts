export class ShutdownAuditLog {
  private readonly _id!: string;
  private readonly _shutdownId: string;
  private readonly _action: string;
  private readonly _actorId?: string;
  private readonly _details: unknown;
  private readonly _ipAddress?: string;
  private readonly _createdAt: Date;

  constructor({
    id,
    shutdownId,
    action,
    actorId,
    details,
    ipAddress,
    createdAt,
  }: {
    id?: string;
    shutdownId: string;
    action: string;
    actorId?: string;
    details: unknown;
    ipAddress?: string;
    createdAt?: Date;
  }) {
    if (id) {
      this._id = id;
    }
    this._shutdownId = shutdownId;
    this._action = action;
    this._actorId = actorId;
    this._details = details;
    this._ipAddress = ipAddress;
    this._createdAt = createdAt ?? new Date();
  }

  get id(): string {
    return this._id;
  }

  get shutdownId(): string {
    return this._shutdownId;
  }

  get action(): string {
    return this._action;
  }

  get actorId(): string | undefined {
    return this._actorId;
  }

  get details(): unknown {
    return this._details;
  }

  get ipAddress(): string | undefined {
    return this._ipAddress;
  }

  get createdAt(): Date {
    return this._createdAt;
  }
}
