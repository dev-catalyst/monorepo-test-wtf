import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import type { STGGameResult } from '../../domain/types/game-result.interface';

export interface StgWinLossResult {
  rank: number;
  payout: number;
  result: STGGameResult;
}

@Injectable()
export class StgResultService {
  constructor(private readonly _configService: ConfigService) {}

  private get _regularPrizeMultiplier(): number {
    const val = this._configService.get<string>('REGULAR_PRIZE_MULTIPLIER');
    return val === undefined ? 0.5 : Number.parseFloat(val);
  }

  private get _minJackpot(): number {
    const val = this._configService.get<string>('MIN_JACKPOT');
    return val === undefined ? 100 : Number.parseFloat(val);
  }

  private get _maxJackpot(): number {
    const val = this._configService.get<string>('MAX_JACKPOT');
    return val === undefined ? 1000 : Number.parseFloat(val);
  }

  private get _minJackpotProbability(): number {
    const val = this._configService.get<string>('MIN_JACKPOT_PROBABILITY');
    return val === undefined ? 0.1 : Number.parseFloat(val);
  }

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
    const { gameAccuracy = 0 } = gameResult;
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

    const randomMultiplier = Math.random() * 0.5 + this._regularPrizeMultiplier;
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
    if (gameAccuracy >= 98 && jackpotValue > this._minJackpot) {
      const modeMultiplier = mode === 'drunk' ? 2 : 1;
      const progress = jackpotValue / this._maxJackpot;
      const probability =
        this._minJackpotProbability *
        modeMultiplier *
        (1 + 2 * progress * progress);
      const randomNumber = Math.random();

      return randomNumber < probability ? jackpotValue : 0;
    }

    return 0;
  }
}
