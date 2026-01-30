import { ReactNode } from 'react';

import { AuthenticateResponse } from '@wtfstudios/game-client';

export interface GameProviderProps {
  /** RGS gateway URL */
  url: string;
  children: ReactNode;
  /** Called when authentication fails or hash is missing */
  onError?: (error: Error) => void;
  /** Called after successful authentication */
  onAuthenticated?: (response: AuthenticateResponse) => void;
  /** Custom error UI — if omitted, renders null on error */
  renderError?: (error: Error) => ReactNode;
  /** Custom loading UI — if omitted, renders null while loading */
  renderLoader?: () => ReactNode;
}
