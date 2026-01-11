import { Suspense } from 'react';

import { type AuthState, initialAuthState } from '@/lib/store';
import { isValidForLeagueLaunch } from '@/lib/store/query/params-helper';
import { GameID } from '@/lib/types/game-type';

import ClientPage from './ClientPage';
import { authenticateLeague } from './actions/live-league/authenticate';

export const dynamic = 'force-dynamic';

type SearchParams = {
  merchantId: string;
  gameId: string;
  playerId: string;
  sessionId: string;
};
type IndexProps = Readonly<{
  searchParams: Promise<SearchParams>;
}>;

export default async function Index({ searchParams }: IndexProps) {
  const sp = await searchParams;

  const merchantId = sp.merchantId;
  const gameId = sp.gameId as GameID;
  const playerId = sp.playerId;
  const sessionId = sp.sessionId;

  let authState: AuthState = initialAuthState;

  if (isValidForLeagueLaunch(merchantId, sessionId, playerId, gameId)) {
    const result = await authenticateLeague(merchantId, playerId);

    if (result) {
      authState = {
        authenticating: false,
        user: {
          id: result.walletAddress,
          walletAddress: result.walletAddress,
        },
      };
    }
  }

  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ClientPage initialAuthState={authState} />
    </Suspense>
  );
}
