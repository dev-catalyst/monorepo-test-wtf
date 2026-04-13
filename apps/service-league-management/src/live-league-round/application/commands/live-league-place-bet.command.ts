import { BadRequestException, Inject, Injectable, Scope } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiProperty } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';

import type { AggregatorAPIService } from '@wtfstudios/common';

import { Command } from '../../../common/application/command.interface';
import { DIToken } from '../../../common/di-tokens';
import type { IBettingGateway } from '../boundaries/betting-gateway.interface';

export class LiveLeagueBetPayload {
  @ApiProperty({ description: 'Race ID', type: String })
  @IsString()
  @IsNotEmpty()
  raceId!: string;

  @ApiProperty({ description: 'Selected option ID', type: String })
  @IsNumber()
  @IsNotEmpty()
  selectedOptionId!: string;

  @ApiProperty({ description: 'Game slug', type: String })
  @IsString()
  @IsNotEmpty()
  gameSlug!: string;

  @ApiProperty({ description: 'Bet amount', type: Number })
  @IsNumber()
  betAmount!: number;
}

export class LiveLeaguePlaceBetCommandInput {
  @ApiProperty({ description: 'Merchant ID', type: String })
  @IsString()
  @IsNotEmpty()
  merchantId!: string;

  @ApiProperty({ description: 'Game ID', type: String })
  @IsString()
  @IsNotEmpty()
  gameId!: string;

  @ApiProperty({ description: 'Session ID', type: String })
  @IsString()
  @IsNotEmpty()
  sessionId!: string;

  @ApiProperty({ description: 'Player ID', type: String })
  @IsString()
  @IsNotEmpty()
  playerId!: string;

  @ApiProperty({ description: 'Round ID', type: String, required: false })
  @IsString()
  @IsOptional()
  roundId?: string;

  @ApiProperty({ description: 'Bet payload', type: LiveLeagueBetPayload })
  @ValidateNested()
  @Type(() => LiveLeagueBetPayload)
  payload!: LiveLeagueBetPayload;
}

export class LiveLeaguePlaceBetCommandOutput {
  @ApiProperty({ description: 'Round ID', type: String })
  roundId!: string;

  @ApiProperty({ description: 'Bet amount', type: Number })
  amount!: number;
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
  constructor(
    @Inject(DIToken.AGGREGATOR_SERVICE)
    private readonly _aggregatorService: AggregatorAPIService,

    @Inject(DIToken.BETTING_GATEWAY)
    private readonly _bettingGateway: IBettingGateway,

    private readonly _configService: ConfigService,
  ) {
    super();
  }

  protected async implementation() {
    const { merchantId, gameId, sessionId, playerId, payload } = this._input;
    const { betAmount, raceId, selectedOptionId, gameSlug } = payload;

    if (betAmount <= 0) {
      throw new BadRequestException('Invalid bet amount');
    }

    const roundId = `llr_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

    // STEP 1: Aggregator (skip in raffle mode)
    if (this._configService.get('RAFFLE_MODE_ENABLED') !== 'true') {
      const response = await this._aggregatorService.call({
        action: 'BET',
        amount: betAmount,
        session_id: sessionId,
        round_id: roundId,
      });

      if (!response || response.status !== 'success') {
        throw new BadRequestException(response ?? 'Aggregator Error');
      }
    }

    // STEP 2: Place bet
    const betResponse = await this._bettingGateway.placeBet({
      raceId,
      betSpec: { horsePicks: [Number(selectedOptionId)] },
      amount: betAmount * 1e6,
      gameSlug,
      merchantId,
      playerId,
      sessionId,
    });

    // STEP 3: Save round
    const leagueRound = await this._dbContext.liveLeagueRoundRepository.create({
      merchantId,
      gameId,
      sessionId,
      playerId,
      ...payload,
      gameRoundId: roundId,
      betId: betResponse.data ? betResponse.data.id : '',
    });

    return {
      roundId: leagueRound.gameRoundId,
      amount: betAmount,
    };
  }
}
