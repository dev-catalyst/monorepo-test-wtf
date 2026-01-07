'use server';

import { API_URL } from '@/lib/constants/api';

export type AuthResult = {
  merchantId?: string;
  playerId?: string;
  walletAddress: string;
};

export async function authenticateLeague(
  merchantId: string,
  playerId: string,
): Promise<AuthResult | null> {
  const params = new URLSearchParams({
    merchantId,
    playerId,
  });

  const resp = await fetch(
    `${API_URL}/live-league-round/user?${params.toString()}`,
    {
      method: 'GET',
      cache: 'no-store',
    },
  );

  if (!resp.ok) return null;

  return resp.json();
}
