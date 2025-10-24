import { Module } from '@nestjs/common';

import { CommandToken, QueryToken } from '../common/di-tokens';
import { UpdateJackpotPoolCommand } from './application/commands/update-jackpot-pool.command';
import { GetJackpotQuery } from './application/queries/get-jackpot.query';
import { JackpotController } from './infrastructure/api/jackpot.controller';

@Module({
  imports: [],
  controllers: [JackpotController],
  providers: [
    {
      provide: QueryToken.GET_JACKPOT_POOL,
      useClass: GetJackpotQuery,
    },
    {
      provide: CommandToken.UPDATE_JACKPOT,
      useClass: UpdateJackpotPoolCommand,
    },
  ],
  exports: [],
})
export class JackpotModule {}
