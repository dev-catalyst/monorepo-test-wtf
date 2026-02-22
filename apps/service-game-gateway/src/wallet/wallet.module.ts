import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';

import { HttpService } from '@wtfstudios/common';

import {
  CommandToken,
  DIToken,
  QueryToken,
  ServiceToken,
} from '../common/di-tokens';
import { GameRoundModule } from '../game-round/game-round.module';
import { BetEventCommand } from './application/commands/bet-event.command';
import { EndRoundCommand } from './application/commands/end-round.command';
import { PlayBetCommand } from './application/commands/play-bet.command';
import { AuthenticateSessionQuery } from './application/queries/authenticate-session.query';
import { GetBalanceQuery } from './application/queries/balance.query';
import { WalletController } from './infrastructure/api/wallet.controller';
import { BalanceStateService } from './infrastructure/services/./balance-state.service';

@Module({
  imports: [HttpModule, GameRoundModule],
  controllers: [WalletController],
  providers: [
    {
      provide: DIToken.HTTP_SERVICE,
      useClass: HttpService,
    },
    {
      provide: ServiceToken.BALANCE_STATE_SERVICE,
      useClass: BalanceStateService,
    },
    {
      provide: QueryToken.AUTHENTICATE_SESSION,
      useClass: AuthenticateSessionQuery,
    },
    {
      provide: QueryToken.GET_BALANCE,
      useClass: GetBalanceQuery,
    },
    {
      provide: CommandToken.PLAY_BET,
      useClass: PlayBetCommand,
    },
    {
      provide: CommandToken.END_ROUND,
      useClass: EndRoundCommand,
    },
    {
      provide: CommandToken.BET_EVENT,
      useClass: BetEventCommand,
    },
  ],
})
export class WalletModule {}
