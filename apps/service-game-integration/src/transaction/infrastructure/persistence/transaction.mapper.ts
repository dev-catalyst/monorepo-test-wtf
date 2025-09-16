import { Prisma, Transaction as TransactionEntity } from '@prisma/client';

import { Currency } from '../../../common/domain/enums/currency.enum';
import { Transaction } from '../../domain/entities/transaction.entity';

import TransactionWhereInput = Prisma.TransactionWhereInput;
import TransactionCreateInput = Prisma.TransactionCreateInput;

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
      bet_transaction_id,
    } = entity;

    const currencyValue = currency as Currency;

    return new Transaction({
      transactionId: id,
      action,
      amount,
      betTransactionId: bet_transaction_id,
      currency: currencyValue,
      gameId: game_id,
      isRoundClosed: is_round_closed,
      playerId: player_id,
      roundId: round_id,
      sessionId: session_id,
      externalSessionId: external_session_id,
    });
  }

  static toWhereEntity(dto: Partial<Transaction>): TransactionWhereInput {
    const { transactionId } = dto;

    return {
      ...(transactionId && { id: transactionId }),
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
      betTransactionId,
    } = dto;

    return {
      ...(action && { action }),
      ...(amount && { amount }),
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
      ...(betTransactionId && { bet_transaction_id: betTransactionId }),
    };
  }
}
