import { Inject, Injectable, Logger, Scope } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';

import { IsEnum } from 'class-validator';
import { lastValueFrom } from 'rxjs';

import {
  ApiErrorCode,
  // BusinessLogicException,
  IntegrationErrorCode,
  InternalServerException,
  ResourceNotFoundException,
} from '@wtfstudios/common';

import { Command } from '../../../common/application/command.interface';
import { type IJobQueue } from '../../../common/application/job-queue.interface';
import type { IMessageQueue } from '../../../common/application/message-queue.interface';
import {
  SESSION_EXPIRY_JOB,
  SESSION_TIMEOUT_MS,
} from '../../../common/application/session.config';
import { DIToken } from '../../../common/di-tokens';
import { EventType } from '../../../common/domain/event.interface';
// import { GameSessionStatus } from '../../../game/domain/enums/game-session.enum';
import { Transaction } from '../../domain/entities/transaction.entity';
import { GameClient } from '../../domain/enums/game-client.enum';
import { TransactionAction } from '../../domain/enums/transaction-action.enum';
import { TransactionEvent } from '../../domain/events/transaction.event';
import { type IGameClientFactory } from '../boundaries/game-client-factory.interface';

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

  constructor(
    @Inject(DIToken.GAME_CLIENT_FACTORY)
    private readonly _gameClientFactory: IGameClientFactory,
    @Inject(DIToken.MESSAGE_QUEUE_SERVICE)
    private readonly _messageQueueService: IMessageQueue,
    @Inject(DIToken.JOB_QUEUE_SERVICE)
    private readonly _jobQueue: IJobQueue,
  ) {
    super();
  }

  protected async implementation(): Promise<CreateTransactionCommandOutput> {
    const { headers, gameClientName, request } = this._input;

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

    // TODO: Decide if we want to allow transactions for non-active sessions (e.g. for processing wins after session is closed, or allowing bets to be placed while session is being closed)
    // if (gameSession.status !== GameSessionStatus.ACTIVE) {
    //   throw new BusinessLogicException(
    //     ApiErrorCode.GAME_SESSION_NOT_ACTIVE,
    //     `Game session with ID ${gameSessionId} is not active`,
    //     `Game session status is '${gameSession.status}' (expected 'ACTIVE') for ID ${gameSessionId}`,
    //   );
    // }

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

    let type: EventType;
    switch (action) {
      case TransactionAction.BET:
        type = EventType.TRANSACTION_BET_REQUEST;
        break;
      case TransactionAction.WIN:
        type = EventType.TRANSACTION_WIN_REQUEST;
        break;
      case TransactionAction.REFUND:
        type = EventType.TRANSACTION_REFUND_REQUEST;
        break;
      default:
        type = EventType.TRANSACTION_BALANCE_REQUEST;
    }

    const response: {
      balance: number;
      transactionId?: string;
      error_code?: IntegrationErrorCode;
      error_description?: string;
    } = await lastValueFrom(
      this._messageQueueService.requestWithResponse(
        new TransactionEvent(type, {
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
        }),
      ),
    );

    this._logger.debug(`(in): ${type}; ${JSON.stringify(response)}`);

    if (response?.error_code) {
      throw new InternalServerException(
        ApiErrorCode.INTERNAL_SERVICE_ERROR,
        `Transaction processing failed with error code ${response.error_code}`,
        `Transaction processing failed for transaction ID ${transaction.transactionId} with error code ${response.error_code} and description: ${response.error_description}`,
      );
    }

    await this._jobQueue.add(
      SESSION_EXPIRY_JOB,
      { sessionId: gameSessionId },
      {
        delay: SESSION_TIMEOUT_MS,
        jobId: `${SESSION_EXPIRY_JOB}-${gameSessionId}`,
      },
    );

    return gameAdapter.transformResponse({ transaction, response });
  }
}
