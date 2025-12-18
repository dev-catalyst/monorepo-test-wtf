import { Module } from '@nestjs/common';

import { QueryToken } from '../common/di-tokens';
import { AuthenticateSessionQuery } from './application/queries/authenticate-session.query';
import { WalletController } from './infrastructure/api/wallet.controller';

@Module({
  controllers: [WalletController],
  providers: [
    {
      provide: QueryToken.AUTHENTICATE_SESSION,
      useClass: AuthenticateSessionQuery,
    },
  ],
})
export class WalletModule {}
