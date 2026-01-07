import { Suspense } from 'react';

import ClientPage from './ClientPage';

import { isValidForLeagueLaunch } from '@/lib/store/query/params-helper';
import { initialAuthState, type AuthState } from '@/lib/store';
import { GameID } from '@/lib/types/game-type';

import { authenticateLeague } from './actions/live-league/authenticate';

export const dynamic = 'force-dynamic';

type SearchParams = Record<string, string | string[] | undefined>;
type IndexProps = Readonly<{
  searchParams: Promise<SearchParams>;
}>;

export default async function Index({ searchParams }: IndexProps) {
  const sp = await searchParams;

  const merchantId = sp.merchantId as string | undefined;
  const gameId = sp.gameId as GameID | undefined;
  const playerId = sp.playerId as string | undefined;
  const sessionId = sp.sessionId as string | undefined;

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
