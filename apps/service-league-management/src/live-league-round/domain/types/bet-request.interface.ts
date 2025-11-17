export interface BetRequest {
  raceId: string;
  betSpec: {
    horsePicks: number[];
  };
  amount: number;
  gameSlug: string;
  merchantId: string;
  playerId: string;
  sessionId: string;
}

export interface BetResponse {
  data?: {
    id: string;
    [key: string]: any;
  };
  [key: string]: any;
}

export interface WinnerPayout {
  betId: string;
  betAmount: string;
  totalPayout: string;
  amountEarned: string;
  tokenAccount: string;
  walletAddress: string;
  percentageOfWinnings: number;
}
