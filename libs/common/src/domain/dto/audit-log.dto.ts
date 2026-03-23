export enum AuditAction {
  BET_PLACED = 'BET_PLACED',
  WIN_PROCESSED = 'WIN_PROCESSED',
  REFUND_PROCESSED = 'REFUND_PROCESSED',
  SESSION_CREATED = 'SESSION_CREATED',
  SESSION_INVALIDATED = 'SESSION_INVALIDATED',
  SHUTDOWN_TRIGGERED = 'SHUTDOWN_TRIGGERED',
  SHUTDOWN_LIFTED = 'SHUTDOWN_LIFTED',
  MERCHANT_AUTH_FAILED = 'MERCHANT_AUTH_FAILED',
  BALANCE_REQUEST = 'BALANCE_REQUEST',
  GAME_LAUNCHED = 'GAME_LAUNCHED',
}

export enum ActorType {
  PLAYER = 'PLAYER',
  MERCHANT = 'MERCHANT',
  SYSTEM = 'SYSTEM',
  ADMIN = 'ADMIN',
}

export enum ResourceType {
  TRANSACTION = 'TRANSACTION',
  SESSION = 'SESSION',
  ROUND = 'ROUND',
  GAME = 'GAME',
  MERCHANT = 'MERCHANT',
  SHUTDOWN = 'SHUTDOWN',
}

export enum AuditStatus {
  SUCCESS = 'SUCCESS',
  FAILURE = 'FAILURE',
}

export interface AuditLogEntry {
  service: string;
  action: AuditAction;
  actorType: ActorType;
  actorId: string;
  resourceType: ResourceType;
  resourceId: string;
  merchantId?: string;
  sessionId?: string;
  beforeState?: Record<string, unknown>;
  afterState?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
  requestId?: string;
  durationMs?: number;
  status: AuditStatus;
  errorCode?: string;
  errorMessage?: string;
}
