import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  Scope,
} from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';

import type { IHttpService } from '@wtfstudios/common';

import { Command } from '../../../common/application/command.interface';
import { DIToken } from '../../../common/di-tokens';
import type { IBettingGateway } from '../boundaries/betting-gateway.interface';

export class LiveLeagueBetPayload {
  @ApiProperty({ description: 'Race ID', type: String })
  @IsString()
  @IsNotEmpty()
  raceId: string;

  @ApiProperty({ description: 'Selected option ID', type: String })
  @IsNumber()
  @IsNotEmpty()
  selectedOptionId: string;

  @ApiProperty({ description: 'Game slug', type: String })
  @IsString()
  @IsNotEmpty()
  gameSlug: string;

  @ApiProperty({ description: 'Bet amount', type: Number })
  @IsNumber()
  betAmount: number;
}

export class LiveLeaguePlaceBetCommandInput {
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

  @ApiProperty({ description: 'Round ID', type: String, required: false })
  @IsString()
  @IsOptional()
  roundId?: string;

  @ApiProperty({ description: 'Bet payload', type: LiveLeagueBetPayload })
  @ValidateNested()
  @Type(() => LiveLeagueBetPayload)
  payload: LiveLeagueBetPayload;
}

export class LiveLeaguePlaceBetCommandOutput {
  @ApiProperty({ description: 'Round ID', type: String })
  roundId: string;

  @ApiProperty({ description: 'Bet amount', type: Number })
  amount: number;
}

export interface ILiveLeaguePlaceBetCommand {
  execute(
    input: LiveLeaguePlaceBetCommandInput,
  ): Promise<LiveLeaguePlaceBetCommandOutput>;
}

@Injectable({ scope: Scope.REQUEST })
export class LiveLeaguePlaceBetCommand
  extends Command<
    LiveLeaguePlaceBetCommandInput,
    LiveLeaguePlaceBetCommandOutput
  >
  implements ILiveLeaguePlaceBetCommand
{
  private readonly _logger = new Logger(LiveLeaguePlaceBetCommand.name);

  constructor(
    @Inject(DIToken.HTTP_SERVICE) private readonly _httpService: IHttpService,
    @Inject(DIToken.BETTING_GATEWAY)
    private readonly _bettingGateway: IBettingGateway,
  ) {
    super();
  }

  protected async implementation() {
    const { merchantId, gameId, sessionId, playerId, payload } = this._input;
    const { betAmount, raceId, selectedOptionId, gameSlug } = payload;

    if (betAmount <= 0) throw new BadRequestException('Invalid bet amount');

    const betResponse = await this._bettingGateway.placeBet({
      raceId: raceId,
      betSpec: { horsePicks: [Number(selectedOptionId)] },
      amount: betAmount * 1e6,
      gameSlug: gameSlug,
      merchantId: merchantId,
      playerId: playerId,
      sessionId: sessionId,
    });

    const leagueRound = await this._dbContext.liveLeagueRoundRepository.create({
      merchantId,
      gameId,
      sessionId,
      playerId,
      ...payload,
      gameRoundId: `llr_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      betId: betResponse?.data?.id,
    });

    const gameIntegrationUrl =
      process.env.GAME_INTEGRATION_URL ||
      'http://localhost:1180/transactions/wtf';

    try {
      await this._httpService.post(`${gameIntegrationUrl}`, {
        action: 'BET',
        amount: betAmount,
        session_id: sessionId,
        round_id: leagueRound.gameRoundId,
      });
    } catch (e) {
      this._logger.error(
        `Failed to notify game integration service: ${e.message}`,
      );
    }

    // TODO: Handle response and errors appropriately

    return {
      roundId: leagueRound.gameRoundId,
      amount: betAmount,
    };
  }
}
