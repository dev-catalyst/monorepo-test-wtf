import { Inject, Injectable, Scope } from '@nestjs/common';

import { Command } from '../../../common/application/command.interface';
import { ServiceToken } from '../../../common/di-tokens';
import { GameSessionStatus } from '../../../game/domain/enums/game-session.enum';
import { type IHttpWebhookService } from '../services/http-webhook-service.interface';

export class TransactionBalanceRequestCommandInput {
  gameSessionId: string;
}

export class TransactionBalanceRequestCommandOutput {
  balance: number;
}

export interface ITransactionBalanceRequestCommand {
  execute(
    args: TransactionBalanceRequestCommandInput,
  ): Promise<TransactionBalanceRequestCommandOutput>;
}

@Injectable({ scope: Scope.REQUEST })
export class TransactionBalanceRequestCommand
  extends Command<
    TransactionBalanceRequestCommandInput,
    TransactionBalanceRequestCommandOutput
  >
  implements ITransactionBalanceRequestCommand
{
  constructor(
    @Inject(ServiceToken.HTTP_WEBHOOK_SERVICE)
    private readonly _httpWebhookService: IHttpWebhookService,
  ) {
    super();
  }

  protected async implementation(): Promise<TransactionBalanceRequestCommandOutput> {
    const { gameSessionId } = this._input;

    // Session is important to identify the player and the context of the transaction
    // Retry logic no needed as this is not a critical operation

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

    const query = {
      action: 'BALANCE',
      currency: gameSession.currency,
      player_id: gameSession.playerId,
      session_id: gameSession.externalSessionId,
    };

    const { data } = await this._httpWebhookService.call<{
      balance: number;
    }>(merchant, query);

    return {
      balance: data.balance,
    };
  }
}
