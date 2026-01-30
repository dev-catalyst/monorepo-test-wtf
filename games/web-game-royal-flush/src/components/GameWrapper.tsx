'use client';

import { GameProvider } from '@wtfstudios/game-ui';

import styles from './GameWrapper.module.css';

interface GameWrapperProps {
  url: string;
}

export function GameWrapper({ url }: GameWrapperProps) {
  const handleError = (error: Error) => {
    console.error('[GameProvider] Application Error:', error.message);
  };

  return (
    <GameProvider
      url={url}
      onError={handleError}
      renderLoader={() => <div>Loading...</div>}
      renderError={(error) => <div>Application Error: {error.message}</div>}
    >
      // manager
      <div className={styles.layout}>
        // header
        <main className={styles.content}>// main canvas</main>
        // footer
      </div>
    </GameProvider>
  );
}
