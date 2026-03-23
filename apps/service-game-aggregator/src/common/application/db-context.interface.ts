import type { IAuditLogRepository } from '../../audit/application/boundaries/audit-log-repository.interface';
import { IGameRepository } from '../../game/application/boundaries/game-repository.interface';
import { IGameSessionActivityRepository } from '../../game/application/boundaries/game-session-activity-repository.interface';
import { IGameSessionRepository } from '../../game/application/boundaries/game-session-repository.interface';
import { IMerchantGameRepository } from '../../merchant-game/application/boundaries/merchant-game-repository.interface';
import { IMerchantRepository } from '../../merchant/application/boundaries/merchant-repository.interface';
import type { IShutdownAffectedTransactionRepository } from '../../shutdown/application/boundaries/shutdown-affected-transaction-repository.interface';
import type { IShutdownAuditRepository } from '../../shutdown/application/boundaries/shutdown-audit-repository.interface';
import type { IShutdownRepository } from '../../shutdown/application/boundaries/shutdown-repository.interface';
import { ITransactionRepository } from '../../transaction/application/boundaries/transaction-repository.interface';

export interface IDbContext {
  get gameRepository(): IGameRepository;

  get gameSessionRepository(): IGameSessionRepository;

  get gameSessionActivityRepository(): IGameSessionActivityRepository;

  get merchantRepository(): IMerchantRepository;

  get merchantGameRepository(): IMerchantGameRepository;

  get transactionRepository(): ITransactionRepository;

  get shutdownRepository(): IShutdownRepository;

  get shutdownAuditRepository(): IShutdownAuditRepository;

  get shutdownAffectedTxRepository(): IShutdownAffectedTransactionRepository;

  get auditLogRepository(): IAuditLogRepository;

  get transactionClient(): unknown;

  startTransaction(): Promise<void>;

  commitTransaction(): Promise<void>;

  rollbackTransaction(): Promise<void>;
}
