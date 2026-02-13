import { Injectable, Scope } from '@nestjs/common';

import { Command } from '../../../common/application/command.interface';

export interface CloseAllPlayerSessionsCommandInput {
  playerId: string;
  merchantId: string;
}

export interface CloseAllPlayerSessionsCommandOutput {
  closed_count: number;
}

export interface ICloseAllPlayerSessionsCommand {
  execute(
    args: CloseAllPlayerSessionsCommandInput,
  ): Promise<CloseAllPlayerSessionsCommandOutput>;
}

@Injectable({ scope: Scope.REQUEST })
export class CloseAllPlayerSessionsCommand
  extends Command<
    CloseAllPlayerSessionsCommandInput,
    CloseAllPlayerSessionsCommandOutput
  >
  implements ICloseAllPlayerSessionsCommand
{
  protected async implementation(): Promise<CloseAllPlayerSessionsCommandOutput> {
    const { playerId, merchantId } = this._input;

    const closedCount =
      await this._dbContext.gameSessionRepository.closeAllPlayerSessions(
        playerId,
        merchantId,
      );

    return {
      closed_count: closedCount,
    };
  }
}
