import { Injectable, Scope } from '@nestjs/common';

import { Query } from '../../../common/application/query.interface';
import { Transaction } from '../../domain/entities/transaction.entity';
import { TransactionAction } from '../../domain/enums/transaction-action.enum';

export class GetDemoGameBalanceQueryInput {
  transaction: Transaction;
}

export class GetDemoGameBalanceQueryOutput {
  balance: number;
  transactionId: string;
}

export interface IGetDemoGameBalanceQuery {
  execute(
    args: GetDemoGameBalanceQueryInput,
  ): Promise<GetDemoGameBalanceQueryOutput>;
}

@Injectable({ scope: Scope.REQUEST })
export class GetDemoGameBalanceQuery
  extends Query<GetDemoGameBalanceQueryInput, GetDemoGameBalanceQueryOutput>
  implements IGetDemoGameBalanceQuery
{
  protected async implementation(): Promise<GetDemoGameBalanceQueryOutput> {
    const { transaction } = this._input;

    const DEMO_STARTING_BALANCE = 10000;

    // Calculate demo balance based on previous transactions in this session
    const transactions = await this._dbContext.transactionRepository.list({
      gameId: transaction.gameId,
      sessionId: transaction.sessionId,
      playerId: transaction.playerId,
    });

    let balance = DEMO_STARTING_BALANCE;

    // Apply all previous transactions to calculate current balance
    for (const tx of [...transactions, transaction]) {
      if (tx.action === TransactionAction.BET) {
        balance -= tx.amount;
      } else if (tx.action === TransactionAction.WIN) {
        balance += tx.amount;
      } else if (tx.action === TransactionAction.REFUND) {
        balance += tx.amount;
      }
    }

    if (transaction.playerId === 'demo-player-2') {
      console.log(transaction);
      console.log(transactions);
      console.log('---');
      console.log(balance);
    }

    return {
      balance,
      transactionId: transaction.transactionId,
    };
  }
}
