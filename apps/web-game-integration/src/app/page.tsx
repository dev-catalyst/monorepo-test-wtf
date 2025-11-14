import Home from '@/components/home/home';
import { type AuthState, initialAuthState } from '@/lib/store/auth/authSlice';
import { initialMiniGameState } from '@/lib/store/mini-game/miniGameSlice';
import { paramsToQueryState } from '@/lib/store/query/querySlice';

import Providers from './Providers';
import QuerySync from './QuerySync';

export const dynamic = 'force-dynamic'; // avoid caching pages that may contain credentials in URL

type SearchParams = Record<string, string | string[] | undefined>;
type IndexProps = Readonly<{
  searchParams: Promise<SearchParams>;
}>;

export default async function Index({ searchParams }: IndexProps) {
  const sp = await searchParams;
  const initialQueryState = paramsToQueryState(sp);

  const authState: AuthState = initialAuthState;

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
