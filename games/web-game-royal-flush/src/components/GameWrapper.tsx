'use client';

import { useCallback, useState } from 'react';

import { AssetProvider } from '@/context/AssetContext';
import { GameAssets, loadGameAssets } from '@/lib/assetLoader';

import { GameProvider } from '@wtfstudios/game-ui';

import { FlushGame } from './FlushGame';
import { FlushRoundManager } from './FlushRoundManager';
import { GameFooter } from './GameFooter';
import { GameHeader } from './GameHeader';
import styles from './GameWrapper.module.css';
import { IntroVideo } from './IntroVideo';
import { LoadingScreen } from './loading-screen';

interface GameWrapperProps {
  url: string;
}

const ErrorScreen = ({ message }: { message: string }) => (
  <div className={styles.errorContainer}>
    <p className={styles.errorText}>Application Error: {message}</p>
  </div>
);

export function GameWrapper({ url }: Readonly<GameWrapperProps>) {
  const [assets, setAssets] = useState<GameAssets | null>(null);
  const [assetProgress, setAssetProgress] = useState(0);
  const [assetError, setAssetError] = useState<string | null>(null);
  const [showIntro, setShowIntro] = useState(true);

  const handleError = useCallback((error: Error) => {
    console.error('[GameProvider] Application Error:', error.message);
  }, []);

  const loadAssets = useCallback(async () => {
    setAssetError(null);
    setAssetProgress(0);

    try {
      const loadedAssets = await loadGameAssets((progress) => {
        setAssetProgress(progress.progress);
      });
      setAssets(loadedAssets);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to load assets';
      console.error('[AssetLoader] Failed to load assets:', error);
      setAssetError(message);
    }
  }, []);

  const handleAuthenticated = useCallback(() => {
    loadAssets();
  }, [loadAssets]);

  const handleIntroEnd = useCallback(() => {
    setShowIntro(false);
  }, []);

  const renderErrorScreen = useCallback(
    (error: Error) => <ErrorScreen message={error.message} />,
    [],
  );

  return (
    <GameProvider
      url={url}
      onError={handleError}
      onAuthenticated={handleAuthenticated}
      renderLoader={() => <LoadingScreen progress={0} />}
      renderError={renderErrorScreen}
    >
      {assets ? (
        <AssetProvider assets={assets}>
          <FlushRoundManager />
          {showIntro && <IntroVideo onVideoEnd={handleIntroEnd} />}
          <div className={styles.layout}>
            {!showIntro && (
              <>
                <GameHeader />
                <GameFooter />
              </>
            )}
            <FlushGame />
          </div>
        </AssetProvider>
      ) : (
        <LoadingScreen
          progress={assetProgress}
          error={assetError}
          onRetryClick={loadAssets}
        />
      )}
    </GameProvider>
  );
}
