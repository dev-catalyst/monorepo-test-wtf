import { BadRequestException, Inject, Injectable, Scope } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';

import { IsNotEmpty, IsNumber, IsString } from 'class-validator';

import type { IHttpService } from '@wtfstudios/common';

import { Command } from '../../../common/application/command.interface';
import { DIToken } from '../../../common/di-tokens';
import type { IGameRoundRepository } from '../../../game-round/application/boundaries/game-round-repository.interface';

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

  @ApiProperty({ description: 'Winning Option ID', type: Number })
  @IsNumber()
  winningOptionId: number;
}

export class LiveLeagueSettleGameCommandOutput {
  @ApiProperty({ description: 'Result: WIN or LOSE', type: String })
  result: string;

  @ApiProperty({ description: 'Round ID', type: String })
  roundId: string;

  @ApiProperty({ description: 'Bet amount', type: Number })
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
    const { merchantId, gameId, sessionId, playerId, roundId } = this._input;

    // Fetch specific round
    const round = await this._dbContext.liveLeagueRoundRepository.getActive({
      merchantId,
      gameId,
      sessionId,
      playerId,
    });

    if (!round) throw new BadRequestException('Round not found');

    const betAmount = round.betAmount;

    const gameIntegrationUrl =
      process.env.GAME_INTEGRATION_URL ||
      'http://localhost:1180/transactions/wtf';

    await this._httpService.post(`${gameIntegrationUrl}`, {
      action: 'LOSE',
      amount: betAmount,
      gameSessionId: sessionId,
      roundId,
    });

    return {
      result: 'LOSE',
      roundId,
      amount: betAmount,
    };
  }
}
