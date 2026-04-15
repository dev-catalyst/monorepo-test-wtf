import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';

import { AggregatorAPIService } from '@wtfstudios/common';

import { CommandToken, DIToken, QueryToken } from '../common/di-tokens';
import { RaffleModule } from '../raffle/raffle.module';
import { LiveLeaguePlaceBetCommand } from './application/commands/live-league-place-bet.command';
import { LiveLeagueSettleGameCommand } from './application/commands/live-league-settle-game.command';
import { GetLegacyUserQuery } from './application/queries/get-legacy-user.query';
import { GetPendingLeagueRoundsQuery } from './application/queries/get-pending-league-rounds.query';
import { LiveLeagueRoundController } from './infrastructure/api/live-league-round.controller';
import { LegacyBettingGateway } from './infrastructure/gateways/legacy-betting.gateway';
import { LiveLeagueSettleProcessor } from './infrastructure/queue/live-league-settle.processor';
import { LiveLeagueSettleScheduler } from './infrastructure/queue/live-league-settle.scheduler';

@Module({
  imports: [
    BullModule.registerQueue({
      name: DIToken.LEAGUE_SETTLE_DISPATCHER,
    }),
    RaffleModule,
  ],
  controllers: [LiveLeagueRoundController],
  providers: [
    LiveLeagueSettleProcessor,
    LiveLeagueSettleScheduler,
    {
      provide: DIToken.AGGREGATOR_SERVICE,
      useClass: AggregatorAPIService,
    },
    {
      provide: DIToken.BETTING_GATEWAY,
      useClass: LegacyBettingGateway,
    },
    {
      provide: QueryToken.GET_LEGACY_USER,
      useClass: GetLegacyUserQuery,
    },
    {
      provide: CommandToken.LEAGUE_ROUND_PLACE_BET,
      useClass: LiveLeaguePlaceBetCommand,
    },
    {
      provide: CommandToken.LEAGUE_ROUND_SETTLE_GAME,
      useClass: LiveLeagueSettleGameCommand,
    },
    {
      provide: QueryToken.GET_PENDING_LEAGUE_ROUNDS,
      useClass: GetPendingLeagueRoundsQuery,
    },
  ],
  exports: [],
})
export class LiveLeagueRoundModule {}
