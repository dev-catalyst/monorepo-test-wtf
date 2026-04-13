import { Global, Module } from '@nestjs/common';

import { GameRoundRepository } from '../../../game-round/infrastructure/persistance/game-round.repository';
import { JackpotPoolRepository } from '../../../jackpot-pool/infrastructure/persistence/jackpot-pool.repository';
import { LiveLeagueRoundRepository } from '../../../live-league-round/infrastructure/persistence/live-league-round.repository';
import { PrizePoolRepository } from '../../../prize-pool/infrastructure/persistence/prize-pool.repository';
import { RaffleTicketRepository } from '../../../raffle/infrastructure/persistance/raffle.repository';
import { DIToken, DbContextToken } from '../../di-tokens';
import { DatabaseClient } from './db-client.js';
import { DbContext } from './db-context';
import { TransactionContext } from './transaction-context';

@Global()
@Module({
  controllers: [],
  providers: [
    DatabaseClient,
    TransactionContext,
    {
      provide: DIToken.DB_CONTEXT,
      useClass: DbContext,
    },
    {
      provide: DbContextToken.GAME_ROUND_REPOSITORY,
      useClass: GameRoundRepository,
    },
    {
      provide: DbContextToken.PRIZE_POOL_REPOSITORY,
      useClass: PrizePoolRepository,
    },
    {
      provide: DbContextToken.JACKPOT_POOL_REPOSITORY,
      useClass: JackpotPoolRepository,
    },
    {
      provide: DbContextToken.LIVE_LEAGUE_ROUND_REPOSITORY,
      useClass: LiveLeagueRoundRepository,
    },
    {
      provide: DbContextToken.RAFFLE_REPOSITORY,
      useClass: RaffleTicketRepository,
    },
  ],
  exports: [
    DatabaseClient,
    TransactionContext,
    {
      provide: DIToken.DB_CONTEXT,
      useClass: DbContext,
    },
    {
      provide: DbContextToken.GAME_ROUND_REPOSITORY,
      useClass: GameRoundRepository,
    },
    {
      provide: DbContextToken.PRIZE_POOL_REPOSITORY,
      useClass: PrizePoolRepository,
    },
    {
      provide: DbContextToken.JACKPOT_POOL_REPOSITORY,
      useClass: JackpotPoolRepository,
    },
    {
      provide: DbContextToken.LIVE_LEAGUE_ROUND_REPOSITORY,
      useClass: LiveLeagueRoundRepository,
    },
    {
      provide: DbContextToken.RAFFLE_REPOSITORY,
      useClass: RaffleTicketRepository,
    },
  ],
})
export class DatabaseClientModule {}
