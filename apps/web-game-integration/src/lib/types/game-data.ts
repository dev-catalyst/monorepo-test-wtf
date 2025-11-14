export interface GamePrize {
  jackpotWon: boolean;
  jackpotAmount: number;
  regularPrize: number;
}

export interface GameDifficulty {
  level: number;
  botMaxSpeed: number;
  botMinSpeed: number;
  catchUpFactor: number;
  maxCatchUpBonus: number;
  variationFactor: number;
  chosenBotIndexes: number[];
  guaranteedPosition?: '2nd-or-worse' | '3rd-or-worse' | 'lose';
}

export interface BetData {
  wagerType: string;
  betAmount: number;
}

export interface GameData {
  roundId: string;
  amount: number;
  gameDifficulty: GameDifficulty;
}

export interface JackpotPoolData {
  id: string;
  merchantId: string;
  gameId: string;
  balance: number;
  isActive: boolean;
}

export interface GameResult {
  transactionId: string;
  roundId: string;
  gamePrize?: GamePrize | null;
  eventResult?: EventResult | null;
}

export interface EventResult {
  eventId: string;
  roundId: string;
  prize: number;
}
