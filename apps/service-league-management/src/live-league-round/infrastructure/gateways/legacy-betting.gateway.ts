import { Injectable, UnauthorizedException } from '@nestjs/common';

import axios from 'axios';

import type { IBettingGateway } from '../../application/boundaries/betting-gateway.interface';
import type {
  BetRequest,
  BetResponse,
  WinnerPayout,
} from '../../domain/types/bet-request.interface';
import type {
  AuthCredentials,
  BettingAuth,
  TokenRefresh,
} from '../../domain/types/betting-auth.interface';

interface Wallet {
  address: string;
  nonce: string;
  userId: string;
  confirmed: boolean | null;
  isMain: boolean;
  walletType: string;
  createdAt: string;
}

interface User {
  id: string;
  fullname?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  occupation?: string | null;
  birthday?: string | null;
  createdAt: string;
  username: string;
}

interface AuthData {
  user: User;
  mainWallet: Wallet;
  isAdmin: boolean;
  addresses: Wallet[];
  accessToken: string;
  refreshToken: string;
}

interface AuthResponse {
  message: string;
  status: string;
  data: AuthData;
}

@Injectable()
export class LegacyBettingGateway implements IBettingGateway {
  private readonly baseUrl = process.env.LEGACY_BASE_URL;
  public readonly secret = process.env.LEGACY_BETTING_SECRET;

  async authenticate(credentials: AuthCredentials): Promise<BettingAuth> {
    const { merchantId, playerId } = credentials;

    const res = await axios.post<AuthResponse>(
      `${this.baseUrl}/user/casino/auth/${merchantId}`,
      { playerId, secret: this.secret },
      { headers: { 'Content-Type': 'application/json' } },
    );

    const { accessToken, refreshToken, mainWallet } = res.data.data;

    return {
      accessToken,
      refreshToken,
      walletAddress: mainWallet.address,
    };
  }

  async refreshToken(refreshToken: string): Promise<TokenRefresh> {
    if (!refreshToken) {
      throw new UnauthorizedException('No refresh token available');
    }

    const res = await axios.post<AuthResponse>(
      `${this.baseUrl}/user/casino/refresh-token`,
      { refreshToken },
      { headers: { 'Content-Type': 'application/json' } },
    );

    return {
      accessToken: res.data.data.accessToken,
      refreshToken: res.data.data.refreshToken,
    };
  }

  async placeBet(request: BetRequest): Promise<BetResponse> {
    const { merchantId, playerId } = request;
    const authData = await this.authenticate({
      merchantId,
      playerId,
    });

    const payload = {
      ...request,
      walletAddress: authData.walletAddress,
      casinoSessionId: request.sessionId + new Date().getTime(),
    };

    try {
      const res = await axios.post(`${this.baseUrl}/bet`, payload, {
        headers: {
          Authorization: `Bearer ${authData.accessToken}`,
          'Content-Type': 'application/json',
        },
      });

      return res.data;
    } catch (err) {
      console.error('Legacy API placeBet error', err?.response?.data || err);

      if (err?.response?.status === 401) {
        // Token expired - could implement retry logic here
      }

      throw err;
    }
  }

  async getRaceResult(raceId: string): Promise<WinnerPayout[] | null> {
    try {
      const { data } = await axios.get(
        `${this.baseUrl}/bet/prediction-market?predMarketIds=${raceId}&includePayout=true`, // ← Added '/bet' prefix
        {
          headers: {
            'Content-Type': 'application/json',
          },
        },
      );

      const market =
        Array.isArray(data?.data) && data.data.length > 0
          ? data.data[0]
          : data?.data;

      if (!market || !market.hasPayoutStatus) {
        return null;
      }

      return market?.payout?.payout?.winners || [];
    } catch (err) {
      console.error(
        'Legacy API getRaceResult error',
        err?.response?.data || err,
      );
      return null;
    }
  }
}
