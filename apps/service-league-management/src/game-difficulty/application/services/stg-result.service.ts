import { Injectable } from '@nestjs/common';

import {
  maxJackpot,
  minJackpot,
  minJackpotProbability,
  regularPrizeMultiplier,
} from '../../../common/domain/enums/environment.enum';
import type { STGGameResult } from '../../domain/types/game-result.interface';

export interface StgWinLossResult {
  rank: number;
  payout: number;
  result: STGGameResult;
}

@Injectable()
export class StgResultService {
  /**
   * Calculate win/loss result for STG game
   */
  calculateWinLossResult(
    betAmount: number,
    prizePoolValue: number,
    mode: 'normal' | 'drunk',
    gameResult: STGGameResult,
    lastGameResult: STGGameResult | null,
  ): StgWinLossResult {
    const { gameAccuracy } = gameResult;
    let firstPlaces = 0;
    const secondPlaces = 0;
    const thirdPlaces = 0;
    const gamesWon = lastGameResult?.gamesWon ?? 0;

    let payout = 0;
    const rank = 0;
    let accuracyTierMultiplier = 0;

    if (gameAccuracy >= 98) {
      accuracyTierMultiplier = 3; // 1st tier
      firstPlaces++;
    } else if (gameAccuracy >= 95) {
      accuracyTierMultiplier = 2; // 2nd tier
    } else if (gameAccuracy >= 90) {
      accuracyTierMultiplier = 1.5; // 3rd tier
    }

    const randomMultiplier = Math.random() * 0.5 + regularPrizeMultiplier;
    const prizeMultiplier = randomMultiplier * accuracyTierMultiplier;
    const calculatedPrize = betAmount * prizeMultiplier;

    const maxPrize = betAmount + (prizePoolValue - betAmount) * 0.5;
    const maxPrizeLimit = Math.min(maxPrize, prizePoolValue);

    payout = Math.min(calculatedPrize, maxPrizeLimit);

    return {
      rank,
      payout: payout === 0 ? -betAmount : payout,
      result: {
        ...gameResult,
        gamesCount: (lastGameResult?.gamesCount ?? 0) + 1,
        gamesWon,
        firstPlaces,
        secondPlaces,
        thirdPlaces,
      },
    };
  }

  /**
   * Calculate jackpot win for STG game
   */
  calculateJackpot(
    gameAccuracy: number,
    mode: 'normal' | 'drunk',
    jackpotValue: number,
  ): number {
    if (gameAccuracy >= 98 && jackpotValue > minJackpot) {
      const modeMultiplier = mode === 'drunk' ? 2 : 1;
      const progress = jackpotValue / maxJackpot;
      const probability =
        minJackpotProbability * modeMultiplier * (1 + 2 * progress * progress);
      const randomNumber = Math.random();

      return randomNumber < probability ? jackpotValue : 0;
    }

    return 0;
  }
}
