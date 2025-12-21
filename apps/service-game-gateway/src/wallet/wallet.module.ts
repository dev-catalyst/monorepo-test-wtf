import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';

import { HttpService } from '@wtfstudios/common';

import { CommandToken, DIToken, QueryToken } from '../common/di-tokens';
import { PlayBetCommand } from './application/commands/play-bet.command';
import { AuthenticateSessionQuery } from './application/queries/authenticate-session.query';
import { WalletController } from './infrastructure/api/wallet.controller';

@Module({
  imports: [HttpModule],
  controllers: [WalletController],
  providers: [
    {
      provide: DIToken.HTTP_SERVICE,
      useClass: HttpService,
    },
    {
      provide: QueryToken.AUTHENTICATE_SESSION,
      useClass: AuthenticateSessionQuery,
    },
    {
      provide: CommandToken.PLAY_BET,
      useClass: PlayBetCommand,
    },
  ],
})
export class WalletModule {}
