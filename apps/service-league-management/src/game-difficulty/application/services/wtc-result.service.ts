import { Injectable } from '@nestjs/common';

import {
  maxJackpot,
  minJackpot,
  minJackpotProbability,
  regularPrizeMultiplier,
} from '../../../common/domain/enums/environment.enum';
import type { WTCGameResult } from '../../domain/types/game-result.interface';

export interface WtcWinLossResult {
  position: number;
  payout: number;
  result: WTCGameResult;
}

@Injectable()
export class WtcResultService {
  /**
   * Calculate win/loss result for WTC game
   */
  calculateWinLossResult(
    betAmount: number,
    prizePoolValue: number,
    gameResult: WTCGameResult,
    lastGameResult: WTCGameResult | null,
  ): WtcWinLossResult {
    const { selectedAnimal, positions } = gameResult;
    let firstPlaces = 0;
    let secondPlaces = 0;
    let thirdPlaces = 0;
    let gamesWon = lastGameResult?.gamesWon ?? 0;

    if (
      !selectedAnimal ||
      !positions ||
      typeof positions[selectedAnimal] !== 'number'
    ) {
      throw new Error(
        'Invalid game result: missing selectedAnimal or positions',
      );
    }

    let payout = 0;
    const position = positions[selectedAnimal];

    // Regular prize for top 3
    const positionMultipliers: Record<number, number> = {
      1: 3,
      2: 2,
      3: 1.5,
    };

    // Calculate regular prize based on position
    const randomMultiplier = Math.random() * 0.5 + regularPrizeMultiplier;
    const positionMultiplier = positionMultipliers[position];

    // Max prize value should be 25% of regularPrizeWallet + paid amount
    const prizeMultiplier = randomMultiplier * positionMultiplier;
    const calculatedPrize = betAmount * prizeMultiplier;
    // In case balance is really low, allow for a max prize of amount + 50% of the balance
    const maxPrize = betAmount + (prizePoolValue - betAmount) * 0.5;
    const maxPrizeLimit = Math.min(maxPrize, prizePoolValue); // Cap total prize at balance

    payout = Math.min(maxPrizeLimit, calculatedPrize);

    if (position === 1) {
      firstPlaces = (lastGameResult?.firstPlaces ?? 0) + 1;
      gamesWon++;
    } else if (position === 2) {
      secondPlaces = (lastGameResult?.secondPlaces ?? 0) + 1;
    } else if (position === 3) {
      thirdPlaces = (lastGameResult?.thirdPlaces ?? 0) + 1;
    }

    return {
      position,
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
   * Calculate jackpot win for WTC game
   */
  calculateJackpot(position: number, jackpotPoolValue: number): number {
    if (position === 1 && jackpotPoolValue >= minJackpot) {
      const progress = jackpotPoolValue / maxJackpot;

      // Use exponential curve to increase probability as balance approaches max
      const probability = minJackpotProbability * (1 + 2 * progress * progress);
      const randomNumber = Math.random();
      return randomNumber < probability ? jackpotPoolValue : 0;
    }

    return 0;
  }
}
