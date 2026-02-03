import { Inject, Injectable, Scope } from '@nestjs/common';

import {
  ApiErrorCode,
  BusinessLogicException,
  ResourceNotFoundException,
} from '@wtfstudios/common';

import { Command } from '../../../common/application/command.interface';
import { type IJobQueue } from '../../../common/application/job-queue.interface';
import {
  SESSION_EXPIRY_JOB,
  SESSION_TIMEOUT_MS,
} from '../../../common/application/session.config';
import { DIToken } from '../../../common/di-tokens';
import { GameSessionStatus } from '../../domain/enums/game-session.enum';

export class UpdateGameSessionCommandInput {
  gameSessionId!: string;
}

export interface IUpdateGameSessionCommand {
  execute(args: UpdateGameSessionCommandInput): Promise<void>;
}

@Injectable({ scope: Scope.REQUEST })
export class UpdateGameSessionCommand
  extends Command<UpdateGameSessionCommandInput, void>
  implements IUpdateGameSessionCommand
{
  constructor(
    @Inject(DIToken.JOB_QUEUE_SERVICE)
    private readonly _jobQueue: IJobQueue,
  ) {
    super();
  }

  protected async implementation(): Promise<void> {
    const { gameSessionId } = this._input;

    const session = await this._dbContext.gameSessionRepository.get({
      gameSessionId,
    });

    if (!session) {
      throw new ResourceNotFoundException(
        ApiErrorCode.GAME_SESSION_NOT_FOUND,
        `Game session with ID ${gameSessionId} not found`,
        `No game session record found for ID ${gameSessionId}`,
      );
    }

    if (session.status !== GameSessionStatus.INITIATED) {
      throw new BusinessLogicException(
        ApiErrorCode.GAME_SESSION_NOT_ACTIVE,
        `Game session with ID ${gameSessionId} is not in INITIATED status`,
        `Game session status is '${session.status}' (expected 'INITIATED') for ID ${gameSessionId}`,
      );
    }

    await this._dbContext.gameSessionRepository.updateStatus(
      gameSessionId,
      GameSessionStatus.ACTIVE,
    );

    await this._jobQueue.add(
      SESSION_EXPIRY_JOB,
      { sessionId: gameSessionId },
      {
        delay: SESSION_TIMEOUT_MS,
        jobId: `${SESSION_EXPIRY_JOB}-${gameSessionId}`,
      },
    );
  }
}
