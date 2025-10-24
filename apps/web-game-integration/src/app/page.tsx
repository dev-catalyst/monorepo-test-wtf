import Home from '@/components/home/home';
import { type AuthState, initialAuthState } from '@/lib/store/auth/authSlice';
import { initialMiniGameState } from '@/lib/store/mini-game/miniGameSlice';
import { isValidForLeagueLaunch } from '@/lib/store/query/params-helper';
import { paramsToQueryState } from '@/lib/store/query/querySlice';

import Providers from './Providers';
import QuerySync from './QuerySync';
import { authenticateLeague } from './actions/live-league/authenticate';

export const dynamic = 'force-dynamic'; // avoid caching pages that may contain credentials in URL

type SearchParams = Record<string, string | string[] | undefined>;
type IndexProps = Readonly<{
  searchParams: Promise<SearchParams>;
}>;

export default async function Index({ searchParams }: IndexProps) {
  const sp = await searchParams;
  const initialQueryState = paramsToQueryState(sp);

  const { merchantId, userId, sessionId, gameId } = initialQueryState;

  let authState: AuthState = initialAuthState;

  if (isValidForLeagueLaunch(merchantId, sessionId, userId, gameId)) {
    const result = await authenticateLeague(
      merchantId,
      gameId.toString(),
      userId,
      sessionId,
    );
    const now = new Date().toISOString();

    if (result?.ok) {
      authState = {
        user: result.user,
        error: null,
        lastCheckedAt: now,
        authenticating: false,
      };
    } else {
      authState = {
        user: null,
        error: null,
        lastCheckedAt: now,
        authenticating: false,
      };
    }
    // (Optional) Clean the URL after successful auth:
    // import { redirect } from 'next/navigation';
    // if (result.ok) redirect('/'); // or redirect to same path without ?userId&merchantId
  }

  return (
    <Providers
      initialQueryState={initialQueryState}
      initialAuthState={authState}
      initialMiniGameState={initialMiniGameState}
    >
      <QuerySync />
      <Home />
    </Providers>
  );
}
