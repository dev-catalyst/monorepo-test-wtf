export class ApiKey {
  private readonly _id!: string;
  private readonly _name: string;
  private readonly _keyHash: string;
  private readonly _isActive: boolean;
  private readonly _lastUsedAt: Date | null;
  private readonly _createdAt: Date;

  constructor({
    id,
    name,
    keyHash,
    isActive,
    lastUsedAt,
    createdAt,
  }: {
    id?: string;
    name: string;
    keyHash: string;
    isActive: boolean;
    lastUsedAt: Date | null;
    createdAt: Date;
  }) {
    if (id) {
      this._id = id;
    }
    this._name = name;
    this._keyHash = keyHash;
    this._isActive = isActive;
    this._lastUsedAt = lastUsedAt;
    this._createdAt = createdAt;
  }

  get id(): string {
    return this._id;
  }

  get name(): string {
    return this._name;
  }

  get keyHash(): string {
    return this._keyHash;
  }

  get isActive(): boolean {
    return this._isActive;
  }

  get lastUsedAt(): Date | null {
    return this._lastUsedAt;
  }

  get createdAt(): Date {
    return this._createdAt;
  }
}
