import { Inject, Injectable, Logger, Scope } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';

import { IsEnum } from 'class-validator';

import {
  ApiErrorCode,
  InternalServerException,
  ResourceNotFoundException,
} from '@wtfstudios/common';

import { Command } from '../../../common/application/command.interface';
import { type IJobQueue } from '../../../common/application/job-queue.interface';
import {
  SESSION_EXPIRY_JOB,
  SESSION_TIMEOUT_MS,
} from '../../../common/application/session.config';
import { CommandToken, DIToken } from '../../../common/di-tokens';
import { Transaction } from '../../domain/entities/transaction.entity';
import { GameClient } from '../../domain/enums/game-client.enum';
import { TransactionAction } from '../../domain/enums/transaction-action.enum';
import { type IGameClientFactory } from '../boundaries/game-client-factory.interface';
import { TransactionFailedRequestOutput } from './dto/transaction-failed-request.dto';
import {
  type ITransactionBalanceRequestCommand,
  TransactionBalanceRequestCommandOutput,
} from './transaction-balance-request.command';
import {
  type ITransactionBetRequestCommand,
  TransactionBetRequestCommandOutput,
} from './transaction-bet-request.command';
import {
  type ITransactionRefundRequestCommand,
  TransactionRefundRequestCommandOutput,
} from './transaction-refund-request.command';
import {
  type ITransactionWinRequestCommand,
  TransactionWinRequestCommandOutput,
} from './transaction-win-request.command';

export class CreateTransactionCommandInput {
  headers!: Record<string, string>;

  @ApiProperty({
    description: 'Game client name',
    type: String,
    example: GameClient.WTF,
    enum: GameClient,
  })
  @IsEnum(GameClient, { message: 'Game Client name should be provided' })
  gameClientName!: GameClient;

  request!: {
    [key: string]: unknown;
  };
}
export class CreateTransactionCommandOutput {
  [key: string]: unknown;
}

export interface ICreateTransactionCommand {
  execute(
    args: CreateTransactionCommandInput,
  ): Promise<CreateTransactionCommandOutput>;
}

@Injectable({ scope: Scope.REQUEST })
export class CreateTransactionCommand
  extends Command<CreateTransactionCommandInput, CreateTransactionCommandOutput>
  implements ICreateTransactionCommand
{
  private readonly _logger = new Logger(CreateTransactionCommand.name);
  private _formattedResponse!: CreateTransactionCommandOutput;
  private _gameSessionId!: string;

  constructor(
    @Inject(DIToken.GAME_CLIENT_FACTORY)
    private readonly _gameClientFactory: IGameClientFactory,
    @Inject(DIToken.JOB_QUEUE_SERVICE)
    private readonly _jobQueue: IJobQueue,
    @Inject(CommandToken.TRANSACTION_BALANCE_REQUEST)
    private readonly _balanceCommand: ITransactionBalanceRequestCommand,
    @Inject(CommandToken.TRANSACTION_BET_REQUEST)
    private readonly _betCommand: ITransactionBetRequestCommand,
    @Inject(CommandToken.TRANSACTION_WIN_REQUEST)
    private readonly _winCommand: ITransactionWinRequestCommand,
    @Inject(CommandToken.TRANSACTION_REFUND_REQUEST)
    private readonly _refundCommand: ITransactionRefundRequestCommand,
  ) {
    super();
  }

  override async execute(
    input: CreateTransactionCommandInput,
  ): Promise<CreateTransactionCommandOutput> {
    this._input = input;

    // Phase 1: Pre-transaction — validate, create records, and call
    // sub-commands (which make HTTP webhook calls) outside the Prisma
    // interactive transaction to avoid timeout on slow merchant webhooks.
    const { headers, gameClientName, request } = input;

    const gameAdapter = this._gameClientFactory.getAdapter(gameClientName);

    await gameAdapter.validateRequest(headers, request);

    const { action, amount, gameSessionId, roundId, isRoundClosed } =
      gameAdapter.transformRequest(request);

    const gameSession = await this._dbContext.gameSessionRepository.get({
      gameSessionId,
    });

    if (!gameSession) {
      throw new ResourceNotFoundException(
        ApiErrorCode.GAME_SESSION_NOT_FOUND,
        `Game session with ID ${gameSessionId} not found`,
        `No game session record found for ID ${gameSessionId}`,
      );
    }

    const transaction = await this._dbContext.transactionRepository.create(
      new Transaction({
        action,
        amount,
        currency: gameSession.currency,
        externalSessionId: gameSession.externalSessionId,
        gameId: gameSession.gameId,
        isRoundClosed,
        playerId: gameSession.playerId,
        roundId,
        sessionId: gameSession.gameSessionId,
      }),
    );

    const commandInput = {
      merchantId: gameSession.merchantId,
      transaction: {
        transactionId: transaction.transactionId,
        action: transaction.action,
        amount: transaction.amount,
        betTransactionId: transaction.betTransactionId,
        currency: transaction.currency,
        gameId: transaction.gameId,
        isRoundClosed: transaction.isRoundClosed,
        playerId: transaction.playerId,
        roundId: transaction.roundId,
        sessionId: transaction.sessionId,
        externalSessionId: transaction.externalSessionId,
        externalTransactionId: transaction.externalTransactionId,
      } as Transaction,
    };

    let response:
      | TransactionBetRequestCommandOutput
      | TransactionWinRequestCommandOutput
      | TransactionRefundRequestCommandOutput
      | TransactionBalanceRequestCommandOutput
      | TransactionFailedRequestOutput;

    switch (action) {
      case TransactionAction.BET:
        response = await this._betCommand.execute(commandInput);
        break;
      case TransactionAction.WIN:
        response = await this._winCommand.execute(commandInput);
        break;
      case TransactionAction.REFUND:
        response = await this._refundCommand.execute(commandInput);
        break;
      default:
        response = await this._balanceCommand.execute(commandInput);
    }

    this._logger.debug(`(in): ${action}; ${JSON.stringify(response)}`);

    if ('error_code' in response) {
      const { error_code, error_description } = response;
      throw new InternalServerException(
        ApiErrorCode.INTERNAL_SERVICE_ERROR,
        `Transaction processing failed with error code ${error_code}`,
        `Transaction processing failed for transaction ID ${transaction.transactionId} with error code ${error_code} and description: ${error_description}`,
      );
    }

    this._formattedResponse = gameAdapter.transformResponse({
      transaction,
      response,
    });
    this._gameSessionId = gameSessionId;

    // Phase 2: Transaction — only fast operations (job queue) run inside the tx
    return await super.execute(input);
  }

  protected async implementation(): Promise<CreateTransactionCommandOutput> {
    await this._jobQueue.add(
      SESSION_EXPIRY_JOB,
      { sessionId: this._gameSessionId },
      {
        delay: SESSION_TIMEOUT_MS,
        jobId: `${SESSION_EXPIRY_JOB}-${this._gameSessionId}`,
      },
    );

    return this._formattedResponse;
  }
}
