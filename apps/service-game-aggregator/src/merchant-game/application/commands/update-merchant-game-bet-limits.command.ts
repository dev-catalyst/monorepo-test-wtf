import { Inject, Injectable, Scope } from '@nestjs/common';

import { Command } from '../../../common/application/command.interface';
import { ServiceToken } from '../../../common/di-tokens';
import type { IBetLimitsCacheService } from '../../../transaction/application/services/bet-limits-cache.service.interface';
import { MerchantGame } from '../../domain/entities/merchant-game.entity';

export class UpdateMerchantGameBetLimitsCommandInput {
  merchantId!: string;
  gameId!: string;
  minBet!: number;
  maxBet!: number;
  betLimits!: MerchantGame['betLimits'];
  isEnabled!: boolean;
}

export interface IUpdateMerchantGameBetLimitsCommand {
  execute(args: UpdateMerchantGameBetLimitsCommandInput): Promise<MerchantGame>;
}

@Injectable({ scope: Scope.REQUEST })
export class UpdateMerchantGameBetLimitsCommand
  extends Command<UpdateMerchantGameBetLimitsCommandInput, MerchantGame>
  implements IUpdateMerchantGameBetLimitsCommand
{
  constructor(
    @Inject(ServiceToken.BET_LIMITS_CACHE)
    private readonly _betLimitsCache: IBetLimitsCacheService,
  ) {
    super();
  }

  protected async implementation(): Promise<MerchantGame> {
    const { merchantId, gameId, betLimits, isEnabled, minBet, maxBet } =
      this._input;

    await this._dbContext.merchantGameRepository.upsert({
      merchantId,
      gameId,
      betLimits,
      isEnabled,
      minBet,
      maxBet,
    });

    const config = await this._dbContext.merchantGameRepository.get(
      merchantId,
      gameId,
    );

    if (!config) {
      throw new Error(
        `MerchantGame not found after update (${merchantId}, ${gameId})`,
      );
    }

    // cache invalidation
    await this._betLimitsCache.invalidateEffectiveBetLimits({
      gameId,
      merchantId,
    });

    return config;
  }
}
