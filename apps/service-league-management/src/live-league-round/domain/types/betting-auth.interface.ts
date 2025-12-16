export interface BettingAuth {
  accessToken: string;
  refreshToken: string;
  walletAddress: string;
}

export interface AuthCredentials {
  merchantId: string;
  playerId: string;
}

export interface TokenRefresh {
  accessToken: string;
  refreshToken: string;
}
