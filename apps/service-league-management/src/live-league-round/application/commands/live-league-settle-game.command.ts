import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  Scope,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiProperty } from '@nestjs/swagger';

import { IsNotEmpty, IsString } from 'class-validator';

import type {
  AggregatorAPIService,
  AggregatorWinResponse,
} from '@wtfstudios/common';

import { Command } from '../../../common/application/command.interface';
import { CommandToken, DIToken } from '../../../common/di-tokens';
import { RewardRaffleTicketsCommand } from '../../../raffle/application/commands/reward-raffle-tickets.command';
import { LiveLeagueRoundStatus } from '../../domain/enums/live-league-round-status.enum';

export class LiveLeagueSettleGameCommandInput {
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

  @ApiProperty({ description: 'Round ID', type: String })
  @IsString()
  @IsNotEmpty()
  roundId!: string;

  @ApiProperty({ description: 'Win amount', type: Number })
  amount!: number;
}

export class LiveLeagueSettleGameCommandOutput {
  @ApiProperty({ description: 'Result: WIN or LOSE', type: String })
  result!: string;

  @ApiProperty({ description: 'Round ID', type: String })
  roundId!: string;

  @ApiProperty({ description: 'Win amount', type: Number })
  amount!: number;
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
  private readonly _logger = new Logger(LiveLeagueSettleGameCommand.name);

  constructor(
    @Inject(DIToken.AGGREGATOR_SERVICE)
    private readonly _aggregatorService: AggregatorAPIService,

    @Inject(CommandToken.RAFFLE_REWARD_TICKETS)
    private readonly _rewardTickets: RewardRaffleTicketsCommand,

    private readonly _configService: ConfigService,
  ) {
    super();
  }

  protected async implementation() {
    const { sessionId, roundId, amount, playerId } = this._input;

    if (this._configService.get('RAFFLE_MODE_ENABLED') !== 'true') {
      // STEP 1: Aggregator settlement
      const response: AggregatorWinResponse =
        await this._aggregatorService.call({
          action: 'WIN',
          amount,
          session_id: sessionId,
          round_id: roundId,
        });

      if (!response || response.status !== 'success') {
        this._logger.error('Aggregator settlement failed', {
          response,
          roundId,
          sessionId,
        });
        throw new BadRequestException('Settle Game transaction failed');
      }
    }

    // STEP 2: Get round
    const liveLeagueRound = await this._dbContext.liveLeagueRoundRepository.get(
      {
        gameRoundId: roundId,
      },
    );

    if (!liveLeagueRound || !liveLeagueRound.id) {
      throw new BadRequestException(
        `Live league round not found for roundId=${roundId}`,
      );
    }

    // STEP 3: Close round
    await this._dbContext.liveLeagueRoundRepository.updateStatus(
      liveLeagueRound.id,
      LiveLeagueRoundStatus.ACTIVE,
      LiveLeagueRoundStatus.SETTLED,
    );

    // STEP 4: Reward tickets on WIN (raffle mode)
    if (
      this._configService.get('RAFFLE_MODE_ENABLED') === 'true' &&
      amount > 0
    ) {
      const rewardTickets = parseInt(
        this._configService.get('RAFFLE_REWARD_TICKETS') ?? '10',
        10,
      );
      await this._rewardTickets.execute({
        playerId,
        raceId: liveLeagueRound.raceId,
        tickets: rewardTickets,
        transactionId: `reward_${roundId}_${playerId}`,
      });
    }

    return {
      roundId,
      amount,
      result: amount > 0 ? 'WIN' : 'LOSE',
    };
  }
}
