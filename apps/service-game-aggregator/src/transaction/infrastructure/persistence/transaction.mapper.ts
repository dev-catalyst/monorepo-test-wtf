import { Currency } from '@wtfstudios/common';
import {
  Prisma,
  Transaction as TransactionEntity,
} from '@wtfstudios/db-client-aggregator';

import { Transaction } from '../../domain/entities/transaction.entity';
import { TransactionAction } from '../../domain/enums/transaction-action.enum';

import TransactionWhereInput = Prisma.TransactionWhereInput;
import TransactionCreateInput = Prisma.TransactionCreateInput;
import TransactionUpdateInput = Prisma.TransactionUpdateInput;

export class TransactionMapper {
  static toDto(entity: TransactionEntity): Transaction {
    const {
      id,
      action,
      amount,
      currency,
      game_id,
      is_round_closed,
      player_id,
      round_id,
      session_id,
      external_session_id,
      external_transaction_id,
      bet_transaction_id,
    } = entity;

    return new Transaction({
      transactionId: id,
      action: action as TransactionAction,
      amount,
      betTransactionId: bet_transaction_id,
      currency: currency as Currency,
      gameId: game_id,
      isRoundClosed: is_round_closed,
      playerId: player_id,
      roundId: round_id,
      sessionId: session_id,
      externalSessionId: external_session_id,
      externalTransactionId: external_transaction_id,
    });
  }

  static toWhereEntity(dto: Partial<Transaction>): TransactionWhereInput {
    const {
      transactionId,
      action,
      amount,
      betTransactionId,
      currency,
      gameId,
      isRoundClosed,
      playerId,
      roundId,
      sessionId,
      externalSessionId,
      externalTransactionId,
    } = dto;

    return {
      ...(transactionId && { id: transactionId }),
      ...(action && { action: action as TransactionAction }),
      ...(amount !== undefined && { amount }),
      ...(betTransactionId && { bet_transaction_id: betTransactionId }),
      ...(currency && { currency: currency as Currency }),
      ...(gameId && { game_id: gameId }),
      ...(isRoundClosed !== undefined && { is_round_closed: isRoundClosed }),
      ...(playerId && { player_id: playerId }),
      ...(roundId && { round_id: roundId }),
      ...(sessionId && { session_id: sessionId }),
      ...(externalSessionId && { external_session_id: externalSessionId }),
      ...{
        external_transaction_id: externalTransactionId || '',
      },
    };
  }

  static toUpdateEntity(dto: Partial<Transaction>): TransactionUpdateInput {
    return {
      ...(dto.isRoundClosed !== undefined && {
        is_round_closed: dto.isRoundClosed,
      }),
      ...(dto.externalTransactionId !== undefined && {
        external_transaction_id: dto.externalTransactionId,
      }),
    };
  }

  static toCreateEntity(dto: Partial<Transaction>): TransactionCreateInput {
    const {
      action,
      amount,
      currency,
      gameId,
      isRoundClosed,
      playerId,
      roundId,
      sessionId,
      externalSessionId,
      externalTransactionId,
      betTransactionId,
    } = dto;

    return {
      ...(action && { action }),
      ...(amount !== undefined && { amount }),
      ...(currency && { currency }),
      ...(gameId && {
        game: {
          connect: { id: gameId },
        },
      }),
      ...(isRoundClosed !== undefined && { is_round_closed: isRoundClosed }),
      ...(playerId && { player_id: playerId }),
      ...(roundId && { round_id: roundId }),
      ...(sessionId && {
        session: {
          connect: { id: sessionId },
        },
      }),
      ...(externalSessionId && { external_session_id: externalSessionId }),
      ...{
        external_transaction_id: externalTransactionId || '',
      },
      ...(betTransactionId && { bet_transaction_id: betTransactionId }),
    };
  }
}
