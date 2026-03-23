import {
  Prisma,
  ShutdownAffectedTransaction as ShutdownAffectedTransactionEntity,
} from '@wtfstudios/db-client-aggregator';

import { ShutdownAffectedTransaction } from '../../domain/entities/shutdown-affected-transaction.entity';

import ShutdownAffectedTransactionCreateInput = Prisma.ShutdownAffectedTransactionCreateInput;

export class ShutdownAffectedTransactionMapper {
  static toDto(
    entity: ShutdownAffectedTransactionEntity,
  ): ShutdownAffectedTransaction {
    return new ShutdownAffectedTransaction({
      id: entity.id,
      shutdownId: entity.shutdown_id,
      transactionId: entity.transaction_id,
      roundId: entity.round_id ?? undefined,
      playerId: entity.player_id,
      merchantId: entity.merchant_id,
      sessionId: entity.session_id,
      action: entity.action,
      amount: Number(entity.amount),
      currency: entity.currency,
      status: entity.status,
      details: entity.details ?? undefined,
      createdAt: entity.created_at,
    });
  }

  static toCreateEntity(
    dto: ShutdownAffectedTransaction,
  ): ShutdownAffectedTransactionCreateInput {
    return {
      shutdown_id: dto.shutdownId,
      transaction_id: dto.transactionId,
      round_id: dto.roundId,
      player_id: dto.playerId,
      merchant_id: dto.merchantId,
      session_id: dto.sessionId,
      action: dto.action,
      amount: dto.amount,
      currency: dto.currency,
      status: dto.status,
      details: dto.details as Prisma.InputJsonValue,
    };
  }
}
