import { Inject, Logger } from '@nestjs/common';

import { SentryTraced } from '@sentry/nestjs';

import { type IEventDispatcher } from '@wtfstudios/common';

import { DIToken } from '../di-tokens';
import { type IDbContext } from './db-context.interface';

const MAX_TRANSACTION_RETRIES = 3;
const RETRY_BASE_DELAY_MS = 100;

function isRetryableTransactionError(error: unknown): boolean {
  return (
    error !== null &&
    typeof error === 'object' &&
    'code' in error &&
    (error as { code: string }).code === 'P2034'
  );
}

export abstract class Command<TInput = void, TOutput = void> {
  protected _input!: TInput;

  private readonly _commandLogger = new Logger('Command');

  @Inject(DIToken.EVENT_DISPATCHER)
  protected _eventDispatcher!: IEventDispatcher;

  @Inject(DIToken.DB_CONTEXT)
  protected _dbContext!: IDbContext;

  @SentryTraced('Command.execute')
  async execute(input: TInput): Promise<TOutput> {
    this._input = input;

    // If already inside a transaction (nested command call), reuse it
    if (this._dbContext.transactionClient) {
      return this.implementation();
    }

    for (let attempt = 0; attempt <= MAX_TRANSACTION_RETRIES; attempt++) {
      await this._dbContext.startTransaction();

      try {
        const result = await this.implementation();

        await this._dbContext.commitTransaction();

        this._eventDispatcher.dispatchEvents();

        return result;
      } catch (error) {
        await this._dbContext.rollbackTransaction();

        if (
          isRetryableTransactionError(error) &&
          attempt < MAX_TRANSACTION_RETRIES
        ) {
          const delay = RETRY_BASE_DELAY_MS * Math.pow(2, attempt);
          this._commandLogger.warn(
            `Transaction write conflict (P2034), retrying attempt ${attempt + 1}/${MAX_TRANSACTION_RETRIES} after ${delay}ms`,
          );
          await new Promise((resolve) => setTimeout(resolve, delay));
          continue;
        }

        throw error;
      }
    }

    throw new Error('Transaction retry limit exceeded');
  }

  protected abstract implementation(): Promise<TOutput> | TOutput;
}
