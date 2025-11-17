import { BadRequestException, Inject, Injectable, Scope } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';

import { IsNotEmpty, IsString } from 'class-validator';

import type { IHttpService } from '@wtfstudios/common';

import { Command } from '../../../common/application/command.interface';
import { DIToken } from '../../../common/di-tokens';
import { LiveLeagueRoundStatus } from '../../domain/enums/live-league-round-status.enum';

export class LiveLeagueSettleGameCommandInput {
  @ApiProperty({ description: 'Merchant ID', type: String })
  @IsString()
  @IsNotEmpty()
  merchantId: string;

  @ApiProperty({ description: 'Game ID', type: String })
  @IsString()
  @IsNotEmpty()
  gameId: string;

  @ApiProperty({ description: 'Session ID', type: String })
  @IsString()
  @IsNotEmpty()
  sessionId: string;

  @ApiProperty({ description: 'Player ID', type: String })
  @IsString()
  @IsNotEmpty()
  playerId: string;

  @ApiProperty({ description: 'Round ID', type: String })
  @IsString()
  @IsNotEmpty()
  roundId: string;

  @ApiProperty({ description: 'Win amount', type: Number })
  amount: number;
}

export class LiveLeagueSettleGameCommandOutput {
  @ApiProperty({ description: 'Result: WIN or LOSE', type: String })
  result: string;

  @ApiProperty({ description: 'Round ID', type: String })
  roundId: string;

  @ApiProperty({ description: 'Win amount', type: Number })
  amount: number;
}

export interface ILiveLeagueSettleGameCommand {
  execute(
    input: LiveLeagueSettleGameCommandInput,
  ): Promise<LiveLeagueSettleGameCommandOutput>;
}

@Injectable({ scope: Scope.REQUEST })
export class LiveLeagueSettleGameCommand
  extends Command<
    LiveLeagueSettleGameCommandInput,
    LiveLeagueSettleGameCommandOutput
  >
  implements ILiveLeagueSettleGameCommand
{
  constructor(
    @Inject(DIToken.HTTP_SERVICE) private readonly _httpService: IHttpService,
  ) {
    super();
  }

  protected async implementation() {
    const { sessionId, roundId, amount } = this._input;

    const gameIntegrationUrl =
      process.env.GAME_INTEGRATION_URL ||
      'http://localhost:1180/transactions/wtf';

    // Make the win/bet transaction
    await this._httpService.post(`${gameIntegrationUrl}`, {
      gameSessionId: sessionId,
      roundId,
      amount,
      action: amount > 0 ? 'WIN' : 'LOSE',
    });

    // Find the round by gameRoundId to get the internal round ID
    const liveLeagueRound = await this._dbContext.liveLeagueRoundRepository.get(
      {
        gameRoundId: roundId,
      },
    );

    if (!liveLeagueRound) {
      throw new BadRequestException(
        `Live league round not found for roundId=${roundId}`,
      );
    }

    // Close the round by updating status from ACTIVE to SETTLED
    await this._dbContext.liveLeagueRoundRepository.updateStatus(
      liveLeagueRound.id,
      LiveLeagueRoundStatus.ACTIVE,
      LiveLeagueRoundStatus.SETTLED,
    );

    return {
      roundId,
      amount,
      result: amount > 0 ? 'WIN' : 'LOSE',
    };
  }
}
