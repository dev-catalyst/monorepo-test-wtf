/**
 * Fake Legacy Betting API for E2E Testing
 *
 * Simulates the Legacy Betting Gateway endpoints:
 * - POST /user/casino/auth/:merchantId → authenticate user
 * - POST /bet → place a bet
 * - GET /bet/prediction-market → get race results
 */

export interface FakeUser {
  merchantId: string;
  playerId: string;
  walletAddress: string;
  accessToken: string;
  refreshToken: string;
}

export interface FakeRaceResult {
  raceId: string;
  hasPayoutStatus: boolean;
  winners: Array<{ userId: string; amount: number }>;
}

export class FakeLegacyAPI {
  private users: Map<string, FakeUser> = new Map();
  private raceResults: Map<string, FakeRaceResult> = new Map();
  private betHistory: Array<{ request: any; response: any }> = [];
  private betCounter = 0;
  private enableErrorSimulation = false;
  private errorType: 'AUTH_FAILED' | 'BET_FAILED' | 'INTERNAL_ERROR' | null =
    null;

  private userKey(merchantId: string, playerId: string): string {
    return `${merchantId}:${playerId}`;
  }

  setUser(
    merchantId: string,
    playerId: string,
    walletAddress = '0xTestWallet123',
  ): void {
    const key = this.userKey(merchantId, playerId);
    this.users.set(key, {
      merchantId,
      playerId,
      walletAddress,
      accessToken: `access-token-${Date.now()}`,
      refreshToken: `refresh-token-${Date.now()}`,
    });
  }

  getUser(merchantId: string, playerId: string): FakeUser | undefined {
    return this.users.get(this.userKey(merchantId, playerId));
  }

  setRaceResult(raceId: string, result: FakeRaceResult): void {
    this.raceResults.set(raceId, result);
  }

  getRaceResult(raceId: string): FakeRaceResult | undefined {
    return this.raceResults.get(raceId);
  }

  simulateError(
    errorType: 'AUTH_FAILED' | 'BET_FAILED' | 'INTERNAL_ERROR' | null,
  ): void {
    this.enableErrorSimulation = errorType !== null;
    this.errorType = errorType;
  }

  authenticate(merchantId: string, playerId: string): any {
    if (this.enableErrorSimulation && this.errorType === 'AUTH_FAILED') {
      return null;
    }

    let user = this.getUser(merchantId, playerId);
    if (!user) {
      // Auto-create user for convenience
      this.setUser(merchantId, playerId);
      user = this.getUser(merchantId, playerId)!;
    }

    return {
      message: 'Success',
      status: 'success',
      data: {
        user: {
          id: playerId,
          username: playerId,
          createdAt: new Date().toISOString(),
        },
        mainWallet: {
          address: user.walletAddress,
          nonce: 'test-nonce',
          userId: playerId,
          confirmed: true,
          isMain: true,
          walletType: 'MAIN',
          createdAt: new Date().toISOString(),
        },
        isAdmin: false,
        addresses: [],
        accessToken: user.accessToken,
        refreshToken: user.refreshToken,
      },
    };
  }

  placeBet(request: any): any {
    if (this.enableErrorSimulation && this.errorType === 'BET_FAILED') {
      throw new Error('Bet placement failed');
    }

    this.betCounter++;
    const betId = `bet-${Date.now()}-${this.betCounter}`;
    const response = { data: { id: betId }, status: 'success' };

    this.betHistory.push({ request, response });
    return response;
  }

  getPredictionMarket(raceId: string): any {
    const result = this.raceResults.get(raceId);
    if (!result || !result.hasPayoutStatus) {
      return { data: [{ hasPayoutStatus: false }] };
    }

    return {
      data: [
        {
          hasPayoutStatus: true,
          payout: {
            payout: {
              winners: result.winners,
            },
          },
        },
      ],
    };
  }

  getBetHistory(): Array<{ request: any; response: any }> {
    return this.betHistory;
  }

  reset(): void {
    this.users.clear();
    this.raceResults.clear();
    this.betHistory = [];
    this.betCounter = 0;
    this.enableErrorSimulation = false;
    this.errorType = null;
  }
}

export const fakeLegacyAPI = new FakeLegacyAPI();
