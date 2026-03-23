export class AuditLog {
  private readonly _id!: string;
  private readonly _timestamp: Date;
  private readonly _service: string;
  private readonly _action: string;
  private readonly _actorType: string;
  private readonly _actorId: string;
  private readonly _resourceType: string;
  private readonly _resourceId: string;
  private readonly _merchantId?: string;
  private readonly _sessionId?: string;
  private readonly _beforeState?: Record<string, unknown>;
  private readonly _afterState?: Record<string, unknown>;
  private readonly _metadata?: Record<string, unknown>;
  private readonly _ipAddress?: string;
  private readonly _requestId?: string;
  private readonly _durationMs?: number;
  private readonly _status: string;
  private readonly _errorCode?: string;
  private readonly _errorMessage?: string;

  constructor({
    id,
    timestamp,
    service,
    action,
    actorType,
    actorId,
    resourceType,
    resourceId,
    merchantId,
    sessionId,
    beforeState,
    afterState,
    metadata,
    ipAddress,
    requestId,
    durationMs,
    status,
    errorCode,
    errorMessage,
  }: {
    id?: string;
    timestamp?: Date;
    service: string;
    action: string;
    actorType: string;
    actorId: string;
    resourceType: string;
    resourceId: string;
    merchantId?: string;
    sessionId?: string;
    beforeState?: Record<string, unknown>;
    afterState?: Record<string, unknown>;
    metadata?: Record<string, unknown>;
    ipAddress?: string;
    requestId?: string;
    durationMs?: number;
    status: string;
    errorCode?: string;
    errorMessage?: string;
  }) {
    if (id) {
      this._id = id;
    }
    this._timestamp = timestamp ?? new Date();
    this._service = service;
    this._action = action;
    this._actorType = actorType;
    this._actorId = actorId;
    this._resourceType = resourceType;
    this._resourceId = resourceId;
    this._merchantId = merchantId;
    this._sessionId = sessionId;
    this._beforeState = beforeState;
    this._afterState = afterState;
    this._metadata = metadata;
    this._ipAddress = ipAddress;
    this._requestId = requestId;
    this._durationMs = durationMs;
    this._status = status;
    this._errorCode = errorCode;
    this._errorMessage = errorMessage;
  }

  get id(): string {
    return this._id;
  }

  get timestamp(): Date {
    return this._timestamp;
  }

  get service(): string {
    return this._service;
  }

  get action(): string {
    return this._action;
  }

  get actorType(): string {
    return this._actorType;
  }

  get actorId(): string {
    return this._actorId;
  }

  get resourceType(): string {
    return this._resourceType;
  }

  get resourceId(): string {
    return this._resourceId;
  }

  get merchantId(): string | undefined {
    return this._merchantId;
  }

  get sessionId(): string | undefined {
    return this._sessionId;
  }

  get beforeState(): Record<string, unknown> | undefined {
    return this._beforeState;
  }

  get afterState(): Record<string, unknown> | undefined {
    return this._afterState;
  }

  get metadata(): Record<string, unknown> | undefined {
    return this._metadata;
  }

  get ipAddress(): string | undefined {
    return this._ipAddress;
  }

  get requestId(): string | undefined {
    return this._requestId;
  }

  get durationMs(): number | undefined {
    return this._durationMs;
  }

  get status(): string {
    return this._status;
  }

  get errorCode(): string | undefined {
    return this._errorCode;
  }

  get errorMessage(): string | undefined {
    return this._errorMessage;
  }
}
