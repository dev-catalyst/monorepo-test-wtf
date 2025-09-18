import { Inject, Injectable, Scope } from '@nestjs/common';

import { Command } from '../../../common/application/command.interface';
import { ServiceToken } from '../../../common/di-tokens';
import { ApiErrorCode } from '../../../common/domain/enums/api-error-codes.enum';
import {
  BusinessLogicException,
  ResourceNotFoundException,
} from '../../../common/infrastructure/exceptions/api.exceptions';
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

    const gameSession = await this._dbContext.gameSessionRepository.get({
      gameSessionId: gameSessionId,
    });

    if (!gameSession) {
      throw new ResourceNotFoundException(
        ApiErrorCode.GAME_SESSION_NOT_FOUND,
        `Game session with ID ${gameSessionId} not found`,
        `No game session record found for ID ${gameSessionId}`,
      );
    }

    if (gameSession.status !== GameSessionStatus.ACTIVE) {
      throw new BusinessLogicException(
        ApiErrorCode.GAME_SESSION_NOT_ACTIVE,
        `Game session with ID ${gameSessionId} is not active`,
        `Game session status is '${gameSession.status}' (expected 'ACTIVE') for ID ${gameSessionId}`,
      );
    }

    const merchant = await this._dbContext.merchantRepository.get({
      merchantId: gameSession.merchantId,
    });

    if (!merchant) {
      throw new ResourceNotFoundException(
        ApiErrorCode.MERCHANT_NOT_FOUND,
        `Merchant with ID ${gameSession.merchantId} not found`,
        `No merchant record found for ID ${gameSession.merchantId}`,
      );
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
