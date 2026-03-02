import { Inject, Injectable, Scope } from '@nestjs/common';

import { Query } from '../../../common/application/query.interface';
import { ServiceToken } from '../../../common/di-tokens';
import { Transaction } from '../../domain/entities/transaction.entity';
import { TransactionAction } from '../../domain/enums/transaction-action.enum';
import type { IDemoBalanceService } from '../services/demo-balance-service.interface';

export class GetDemoGameBalanceQueryInput {
  transaction!: Transaction;
}

export class GetDemoGameBalanceQueryOutput {
  balance!: number;
  transactionId!: string;
}

export interface IGetDemoGameBalanceQuery {
  execute(
    args: GetDemoGameBalanceQueryInput,
  ): Promise<GetDemoGameBalanceQueryOutput>;
}

const DEMO_STARTING_BALANCE = 10000;

@Injectable({ scope: Scope.REQUEST })
export class GetDemoGameBalanceQuery
  extends Query<GetDemoGameBalanceQueryInput, GetDemoGameBalanceQueryOutput>
  implements IGetDemoGameBalanceQuery
{
  constructor(
    @Inject(ServiceToken.DEMO_BALANCE_SERVICE)
    private readonly _demoBalanceService: IDemoBalanceService,
  ) {
    super();
  }

  protected async implementation(): Promise<GetDemoGameBalanceQueryOutput> {
    const { transaction } = this._input;

    // Try cache first
    const cached = await this._demoBalanceService.getBalance(
      transaction.sessionId,
    );

    if (cached !== null) {
      // Cache hit: atomically apply delta via INCRBYFLOAT (no lost-update race)
      const delta = this.getDelta(transaction);
      const balance = await this._demoBalanceService.adjustBalance(
        transaction.sessionId,
        delta,
      );
      return { balance, transactionId: transaction.transactionId };
    }

    // Cache miss: fall back to DB replay
    const balance = await this.replayFromDb(transaction.sessionId);
    await this._demoBalanceService.setBalance(transaction.sessionId, balance);

    return { balance, transactionId: transaction.transactionId };
  }

  private getDelta(transaction: Transaction): number {
    if (transaction.action === TransactionAction.BET) {
      return -transaction.amount;
    }
    if (
      transaction.action === TransactionAction.WIN ||
      transaction.action === TransactionAction.REFUND
    ) {
      return transaction.amount;
    }
    return 0;
  }

  private async replayFromDb(sessionId: string): Promise<number> {
    const transactions = await this._dbContext.transactionRepository.list({
      sessionId,
    });

    let balance = DEMO_STARTING_BALANCE;

    for (const tx of transactions) {
      if (tx.action === TransactionAction.BET) {
        balance -= tx.amount;
      } else if (tx.action === TransactionAction.WIN) {
        balance += tx.amount;
      } else if (tx.action === TransactionAction.REFUND) {
        balance += tx.amount;
      }
    }

    return balance;
  }
}
