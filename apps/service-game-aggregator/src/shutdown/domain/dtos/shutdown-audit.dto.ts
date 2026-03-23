import type { ShutdownAffectedTransaction } from '../entities/shutdown-affected-transaction.entity';
import type { ShutdownAuditLog } from '../entities/shutdown-audit-log.entity';
import { Shutdown } from '../entities/shutdown.entity';

export enum ShutdownAuditAction {
  TRIGGERED = 'TRIGGERED',
  LIFTED = 'LIFTED',
  TX_BLOCKED = 'TX_BLOCKED',
  TX_REFUNDED = 'TX_REFUNDED',
}

export interface ShutdownAuditData {
  shutdownId: string;
  action: ShutdownAuditAction;
  details: Record<string, unknown>;
  ipAddress?: string;
}

export interface BlockedTransactionInfo {
  id: string;
  roundId?: string;
  playerId: string;
  merchantId: string;
  sessionId: string;
  amount: number;
  currency: string;
}

export interface RefundedTransactionInfo {
  originalTxId: string;
  refundTxId: string;
  roundId?: string;
  playerId: string;
  merchantId: string;
  sessionId: string;
  amount: number;
  currency: string;
}

export interface PendingTransactionResult {
  found: number;
  refunded: number;
  completed: number;
  errors: Array<{ transactionId: string; error: string }>;
}

export interface ShutdownReport {
  shutdown: Shutdown;
  auditLogs: ShutdownAuditLog[];
  summary: {
    blockedTransactions: number;
    refundedTransactions: number;
    totalBlockedAmount: number;
    totalRefundedAmount: number;
    affectedPlayers: number;
    affectedMerchants: number;
  };
  affectedTransactions: ShutdownAffectedTransaction[];
}
