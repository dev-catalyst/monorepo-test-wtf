import { Controller, Inject } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';

import { MessageQueuePayload } from '@wtfstudios/common';

import { CommandToken } from '../../../common/di-tokens';
import { EventType } from '../../../common/domain/event.interface';
import {
  type IUpdateGameSessionCommand,
  UpdateGameSessionCommandInput,
} from '../../application/commands/update-game-session.command';

@Controller()
export class GameSessionControllerKafka {
  constructor(
    @Inject(CommandToken.UPDATE_GAME_SESSION)
    private readonly _updateGameSessionCommand: IUpdateGameSessionCommand,
  ) {}

  @MessagePattern(EventType.GAME_SESSION_INITIALIZED)
  async handleGameSessionInitialized(
    @MessageQueuePayload() payload: { id: string },
  ): Promise<void> {
    const input = new UpdateGameSessionCommandInput();
    input.gameSessionId = payload.id;

    try {
      await this._updateGameSessionCommand.execute(input);
    } catch (e) {
      // TODO: Implement proper error handling and logging here
      console.log(e);
    }
  }
}
