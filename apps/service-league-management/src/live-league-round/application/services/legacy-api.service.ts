import { Injectable, UnauthorizedException } from '@nestjs/common';

import axios from 'axios';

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
export class LegacyApiService {
  private readonly baseUrl = process.env.LEGACY_BASE_URL;

  private accessToken: string | null = null;
  private refreshToken: string | null = null;
  private walletAddress: string | null = null;

  /**
   * INITIAL LOGIN: merchantId + playerId + secret -> tokens
   */
  async getAccessToken(merchantId: string, playerId: string, secret: string) {
    const res = await axios.post<AuthResponse>(
      `${this.baseUrl}/user/casino/auth/${merchantId}`,
      { playerId, secret },
      { headers: { 'Content-Type': 'application/json' } },
    );

    this.accessToken = res.data.data.accessToken;
    this.refreshToken = res.data.data.refreshToken;
    this.walletAddress = res.data.data.mainWallet.address;

    return {
      accessToken: this.accessToken,
      refreshToken: this.refreshToken,
    };
  }

  /**
   * REFRESH TOKEN: Update tokens when expired
   */
  async refreshAccessToken() {
    if (!this.refreshToken) {
      throw new UnauthorizedException('No refresh token available');
    }

    const res = await axios.post<AuthResponse>(
      `${this.baseUrl}/user/casino/refresh-token`,
      { refreshToken: this.refreshToken },
      { headers: { 'Content-Type': 'application/json' } },
    );

    this.accessToken = res.data.data.accessToken;
    this.refreshToken = res.data.data.refreshToken;

    return {
      accessToken: this.accessToken,
      refreshToken: this.refreshToken,
    };
  }

  /**
   * PLACE BET: automatically uses stored token & retries if expired
   */
  async placeBet(payload) {
    if (!this.accessToken) {
      const { merchantId, playerId } = payload;
      const resp = await this.getAccessToken(merchantId, playerId, 'secret'); // Secret can be empty for token refresh
    }

    const payloadTransform = {
      ...payload,
      walletAddress: this.walletAddress,
      casinoSessionId: payload.sessionId + new Date().getTime(),
    };
    try {
      const res = await axios.post(`${this.baseUrl}/bet`, payloadTransform, {
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
        },
      });

      return res.data;
    } catch (err: any) {
      console.error('Legacy API placeBet error', err?.response.data || err);
      // Token expired -> refresh & retry once
      if (err?.response?.status === 401) {
        await this.refreshAccessToken();

        const retry = await axios.post(
          `${this.baseUrl}/bet`,
          payloadTransform,
          {
            headers: {
              Authorization: `Bearer ${this.accessToken}`,
              'Content-Type': 'application/json',
            },
          },
        );

        return retry.data;
      }

      throw err;
    }
  }
}
