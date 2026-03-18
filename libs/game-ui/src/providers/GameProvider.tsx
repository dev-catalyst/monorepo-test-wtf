'use client';

import { createContext, useContext, useEffect, useRef, useState } from 'react';

import { GameClient, GameClientError } from '@wtfstudios/game-client';

import { useGameStore } from '../store';
import { GameProviderProps } from './types.js';

const GameClientContext = createContext<GameClient | null>(null);

export function useGameClient(): GameClient {
  const client = useContext(GameClientContext);
  if (!client) {
    throw new Error(
      'useGameClient must be used within a GameProvider. ' +
        'Wrap your component tree with <GameProvider>.',
    );
  }
  return client;
}

export function GameProvider({
  url,
  children,
  onError,
  onAuthenticated,
  renderError,
  renderLoader,
}: GameProviderProps) {
  const [client, setClient] = useState<GameClient | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const initialize = useGameStore((state) => state.initialize);
  const setIsLoading = useGameStore((state) => state.setIsLoading);
  const initRef = useRef(false);

  useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;

    const init = async () => {
      try {
        const hash = new URLSearchParams(window.location.search).get('hash');

        if (!hash) {
          throw new GameClientError('Session hash is missing from URL');
        }

        const gameClient = new GameClient({ hash, url });
        const authResponse = await gameClient.authenticate();

        initialize({
          currency: authResponse.currency,
          sessionId: authResponse.session_id,
          betLimits: authResponse.bet_limits,
        });

        setClient(gameClient);
        onAuthenticated?.(authResponse);
      } catch (err) {
        setIsLoading(false);
        const normalized =
          err instanceof Error
            ? err
            : new Error('Unknown authentication error');
        setError(normalized);
        onError?.(normalized);
      }
    };

    init();
  }, [url, initialize, setIsLoading, onError, onAuthenticated]);

  if (error) {
    return renderError ? <>{renderError(error)}</> : null;
  }

  if (!client) {
    return renderLoader ? <>{renderLoader()}</> : null;
  }

  return (
    <GameClientContext.Provider value={client}>
      {children}
    </GameClientContext.Provider>
  );
}
