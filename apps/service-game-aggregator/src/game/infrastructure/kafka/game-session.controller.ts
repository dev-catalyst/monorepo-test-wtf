import { Controller, Inject, UseFilters } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';

import { KafkaExceptionFilter, MessageQueuePayload } from '@wtfstudios/common';

import { CommandToken } from '../../../common/di-tokens';
import { EventType } from '../../../common/domain/event.interface';
import {
  type IActivateGameSessionCommand,
  UpdateGameSessionCommandInput,
} from '../../application/commands/activate-game-session-command.service';

@Controller()
@UseFilters(KafkaExceptionFilter)
export class GameSessionControllerKafka {
  constructor(
    @Inject(CommandToken.ACTIVATE_GAME_SESSION)
    private readonly _activateGameSessionCommand: IActivateGameSessionCommand,
  ) {}

  @MessagePattern(EventType.GAME_SESSION_INITIALIZED)
  async handleGameSessionInitialized(
    @MessageQueuePayload() payload: { id: string },
  ): Promise<void> {
    const input = new UpdateGameSessionCommandInput();
    input.gameSessionId = payload.id;

    await this._activateGameSessionCommand.execute(input);
  }
}
