// Casino-style dynamic difficulty system with 5 levels
export enum GameDifficulty {
  EASY = 1,
  NORMAL = 2,
  HARD = 3,
  BRUTAL = 4,
  NIGHTMARE = 5,
}

export interface DifficultyParams {
  catchUpFactor: number
  maxCatchUpBonus: number
  variationFactor: number
  botMinSpeed: number
  botMaxSpeed: number
  guaranteedPosition?: '2nd-or-worse' | '3rd-or-worse' | 'lose'
  level?: GameDifficulty
  chosenBotIndexes?: number[]
}

export interface CalculateDifficultyArgs {
  animal?: string
  previousGamesCount: number
  firstPlaces: number
  secondPlaces: number
  thirdPlaces: number
  betAmount: number
  regularWalletBalance: number
}
