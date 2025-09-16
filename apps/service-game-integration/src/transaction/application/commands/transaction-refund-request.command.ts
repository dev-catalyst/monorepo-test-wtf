import { Inject, Injectable, Logger, Scope } from '@nestjs/common';

import { Command } from '../../../common/application/command.interface';
import { ServiceToken } from '../../../common/di-tokens';
import type { IHttpWebhookService } from '../services/http-webhook-service.interface';

export class TransactionRefundRequestCommandInput {
  gameSessionId: string;
}

export interface ITransactionRefundRequestCommand {
  execute(args: TransactionRefundRequestCommandInput): Promise<void>;
}

@Injectable({ scope: Scope.REQUEST })
export class TransactionRefundRequestCommand
  extends Command<TransactionRefundRequestCommandInput>
  implements ITransactionRefundRequestCommand
{
  private readonly _logger = new Logger(TransactionRefundRequestCommand.name);

  constructor(
    @Inject(ServiceToken.HTTP_WEBHOOK_SERVICE)
    private readonly _httpWebhookService: IHttpWebhookService,
  ) {
    super();
  }

  protected async implementation(): Promise<void> {
    this._logger.debug(`Executing TransactionRefundRequestCommand...`);
  }
}
