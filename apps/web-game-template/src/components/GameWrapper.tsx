'use client';

import { GameProvider } from '@wtfstudios/game-ui';

import { GameFooter } from './GameFooter';
import { GameHeader } from './GameHeader';
import styles from './GameWrapper.module.css';
import { LoadingScreen } from './LoadingScreen';
import { PlinkoBoard } from './PlinkoBoard';
import { PlinkoRoundManager } from './PlinkoRoundManager';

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
      renderLoader={() => <LoadingScreen />}
      renderError={(error) => <div>Application Error: {error.message}</div>}
    >
      <PlinkoRoundManager />
      <div className={styles.layout}>
        <GameHeader />
        <main className={styles.content}>
          <PlinkoBoard />
        </main>
        <GameFooter />
      </div>
    </GameProvider>
  );
}
