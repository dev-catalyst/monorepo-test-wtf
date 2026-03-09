import { Inject, Injectable, Scope } from '@nestjs/common';

import { Query } from '../../../common/application/query.interface';
import { ServiceToken } from '../../../common/di-tokens';
import type { IBetLimitsCacheService } from '../services/bet-limits-cache.service.interface';

export class GetEffectiveBetLimitsQueryInput {
  merchantId!: string;
  gameId!: string;
  currency!: string;
}

export type GetEffectiveBetLimitsQueryOutput = {
  minBet: number;
  maxBet: number;
  betLimits?: unknown;
} | null;

export interface IGetEffectiveBetLimitsQuery {
  execute(
    input: GetEffectiveBetLimitsQueryInput,
  ): Promise<GetEffectiveBetLimitsQueryOutput>;
}

@Injectable({ scope: Scope.REQUEST })
export class GetEffectiveBetLimitsQuery
  extends Query<
    GetEffectiveBetLimitsQueryInput,
    GetEffectiveBetLimitsQueryOutput
  >
  implements IGetEffectiveBetLimitsQuery
{
  constructor(
    @Inject(ServiceToken.BET_LIMITS_CACHE)
    private readonly betLimitsCache: IBetLimitsCacheService,
  ) {
    super();
  }

  protected async implementation(): Promise<GetEffectiveBetLimitsQueryOutput> {
    const { merchantId, gameId, currency } = this._input;

    // ✅ cache first
    const cached = await this.betLimitsCache.getEffectiveBetLimits({
      merchantId,
      gameId,
      currency,
    });

    if (cached) return cached;

    // ✅ merchantGame
    const merchantGame = await this._dbContext.merchantGameRepository.get(
      merchantId,
      gameId,
    );

    if (merchantGame) {
      const limits = {
        minBet: merchantGame.minBet,
        maxBet: merchantGame.maxBet,
        betLimits: merchantGame.betLimits,
      };

      await this.betLimitsCache.setEffectiveBetLimits(
        { merchantId, gameId, currency },
        limits,
      );

      return limits;
    }

    // ✅ fallback gameConfig
    const gameConfig = await this._dbContext.gameRepository.get({
      gameId,
    });

    if (gameConfig) {
      const limits = {
        minBet: gameConfig.minBet,
        maxBet: gameConfig.maxBet,
        betLimits: gameConfig.betLimits,
      };

      await this.betLimitsCache.setEffectiveBetLimits(
        { merchantId, gameId, currency },
        limits,
      );

      return limits;
    }

    return null;
  }
}
