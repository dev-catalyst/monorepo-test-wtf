export enum STGDifficulty {
  EASY = 1,
  NORMAL = 2,
  HARD = 3,
  BRUTAL = 4,
  NIGHTMARE = 5,
}

export enum STGMode {
  STANDARD = 'standard',
  DRUNK = 'drunk',
}

export interface STGDifficultyParams {
  shakeIntensity: number;
  level: STGDifficulty;
}

export interface STGDifficultyArgs {
  previousGamesCount: number;
  firstPlaces: number;
  secondPlaces: number;
  thirdPlaces: number;
  betAmount: number;
  regularWalletBalance: number;
}
