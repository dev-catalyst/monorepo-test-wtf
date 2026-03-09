import { Global, Module } from '@nestjs/common';

import {
  CommandToken,
  DbContextToken,
  QueryToken,
  ServiceToken,
} from '../common/di-tokens';
import { MerchantModule } from '../merchant/merchant.module';
import { BetLimitsCacheService } from '../transaction/infrastructure/services/bet-limits-cache.service';
import { UpdateMerchantGameBetLimitsCommand } from './application/commands/update-merchant-game-bet-limits.command';
import { GetMerchantGameConfigQuery } from './application/queries/get-merchant-game-config.query';
import { MerchantGameController } from './infrastructure/api/merchant-game.controller';
import { MerchantGameRepository } from './infrastructure/persistance/merchant-game.repository';

@Global()
@Module({
  imports: [MerchantModule],
  controllers: [MerchantGameController],
  providers: [
    {
      provide: DbContextToken.MERCHANT_GAME_CONFIG_REPOSITORY,
      useClass: MerchantGameRepository,
    },
    {
      provide: ServiceToken.BET_LIMITS_CACHE,
      useClass: BetLimitsCacheService,
    },
    {
      provide: QueryToken.GET_MERCHANT_GAME_CONFIG,
      useClass: GetMerchantGameConfigQuery,
    },
    {
      provide: CommandToken.UPDATE_MERCHANT_GAME_CONFIG,
      useClass: UpdateMerchantGameBetLimitsCommand,
    },
  ],
})
export class MerchantGameModule {}
