import { Inject, Injectable, Scope } from '@nestjs/common';

import { Command } from '../../../common/application/command.interface';
import { ServiceToken } from '../../../common/di-tokens';
import { GameSessionStatus } from '../../../game/domain/enums/game-session.enum';
import { Transaction } from '../../domain/entities/transaction.entity';
import type { IHttpWebhookService } from '../services/http-webhook-service.interface';

export class TransactionWinRequestCommandInput {
  gameSessionId: string;
  amount: number;
  gameId: string;
  isRoundClosed: boolean;
  roundId: string;
  betTransactionId: string;
}

export class TransactionWinRequestCommandOutput {
  balance: number;
  transactionId: string;
}

export interface ITransactionWinRequestCommand {
  execute(
    args: TransactionWinRequestCommandInput,
  ): Promise<TransactionWinRequestCommandOutput>;
}

@Injectable({ scope: Scope.REQUEST })
export class TransactionWinRequestCommand
  extends Command<
    TransactionWinRequestCommandInput,
    TransactionWinRequestCommandOutput
  >
  implements ITransactionWinRequestCommand
{
  constructor(
    @Inject(ServiceToken.HTTP_WEBHOOK_SERVICE)
    private readonly _httpWebhookService: IHttpWebhookService,
  ) {
    super();
  }

  protected async implementation(): Promise<TransactionWinRequestCommandOutput> {
    const {
      gameSessionId,
      amount,
      gameId,
      isRoundClosed,
      roundId,
      betTransactionId,
    } = this._input;

    const gameSession = await this._dbContext.gameSessionRepository.get({
      gameSessionId: gameSessionId,
    });

    if (!gameSession) {
      throw new Error('Game session not found');
    }

    if (gameSession.status !== GameSessionStatus.ACTIVE) {
      throw new Error('Game session is not active');
    }

    const merchant = await this._dbContext.merchantRepository.get({
      merchantId: gameSession.merchantId,
    });

    if (!merchant) {
      throw new Error('Merchant not found');
    }

    const { transactionId, action } =
      await this._dbContext.transactionRepository.create(
        new Transaction({
          action: 'WIN',
          amount,
          currency: gameSession.currency,
          gameId,
          isRoundClosed,
          playerId: gameSession.playerId,
          roundId,
          sessionId: gameSession.gameSessionId,
          externalSessionId: gameSession.externalSessionId,
          betTransactionId,
        }),
      );

    const query = {
      action,
      amount,
      currency: gameSession.currency,
      game_id: gameId,
      is_round_closed: isRoundClosed,
      player_id: gameSession.playerId,
      round_id: roundId,
      session_id: gameSession.externalSessionId,
      transaction_id: transactionId,
      bet_transaction_id: betTransactionId,
    };

    const { data } = await this._httpWebhookService.call<{
      balance: number;
      transaction_id: string;
    }>(merchant, query);

    return {
      balance: data.balance,
      transactionId: transactionId,
    };
  }
}
