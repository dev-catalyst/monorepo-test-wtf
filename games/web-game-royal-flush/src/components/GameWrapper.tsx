'use client';

import { useCallback, useEffect, useState } from 'react';

import { AssetProvider } from '@/context/AssetContext';
import { GameAssets, loadGameAssets } from '@/lib/assetLoader';

import { GameProvider } from '@wtfstudios/game-ui';

import styles from './GameWrapper.module.css';
import { IntroVideo } from './IntroVideo';
import { LoadingScreen } from './LoadingScreen';

interface GameWrapperProps {
  url: string;
}

type LoadingPhase = 'auth' | 'assets' | 'ready';

// Extracted to avoid creating new function on each render
const AuthLoadingScreen = () => <LoadingScreen progress={0} />;

const ErrorScreen = ({ message }: { message: string }) => (
  <div className={styles.errorContainer}>
    <p className={styles.errorText}>Application Error: {message}</p>
  </div>
);

export function GameWrapper({ url }: GameWrapperProps) {
  const [loadingPhase, setLoadingPhase] = useState<LoadingPhase>('auth');
  const [assetProgress, setAssetProgress] = useState(0);
  const [assetError, setAssetError] = useState<string | null>(null);
  const [assets, setAssets] = useState<GameAssets | null>(null);
  const [showIntro, setShowIntro] = useState(true);

  const handleError = useCallback((error: Error) => {
    console.error('[GameProvider] Application Error:', error.message);
  }, []);

  const handleAuthenticated = useCallback(() => {
    setLoadingPhase('assets');
  }, []);

  const loadAssets = useCallback(async () => {
    // Reset state for clean retry
    setAssetError(null);
    setAssetProgress(0);
    setLoadingPhase('assets');

    try {
      const loadedAssets = await loadGameAssets((progress) => {
        setAssetProgress(progress.progress);
      });

      setAssets(loadedAssets);
      setLoadingPhase('ready');
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to load assets';
      console.error('[AssetLoader] Failed to load assets:', error);
      setAssetError(message);
    }
  }, []);

  // Load assets after authentication
  useEffect(() => {
    if (loadingPhase !== 'assets') return;
    loadAssets();
  }, [loadingPhase, loadAssets]);

  const handleRetryClick = useCallback(() => {
    loadAssets();
  }, [loadAssets]);

  const handleIntroEnd = useCallback(() => {
    setShowIntro(false);
  }, []);

  const renderErrorScreen = useCallback(
    (error: Error) => <ErrorScreen message={error.message} />,
    [],
  );

  // Show loading screen during auth or asset loading
  if (loadingPhase !== 'ready' || !assets) {
    return (
      <GameProvider
        url={url}
        onError={handleError}
        onAuthenticated={handleAuthenticated}
        renderLoader={AuthLoadingScreen}
        renderError={renderErrorScreen}
      >
        <LoadingScreen
          progress={loadingPhase === 'auth' ? 0 : assetProgress}
          error={assetError}
          onRetryClick={handleRetryClick}
        />
      </GameProvider>
    );
  }

  // Show game content when ready
  // IntroVideo overlays with z-50 and fades out when video ends
  return (
    <GameProvider
      url={url}
      onError={handleError}
      onAuthenticated={handleAuthenticated}
      renderLoader={AuthLoadingScreen}
      renderError={renderErrorScreen}
    >
      <AssetProvider assets={assets}>
        {showIntro && <IntroVideo onVideoEnd={handleIntroEnd} />}
        <div className={styles.layout}>
          <main className={styles.content}>
            {/* Game canvas will go here */}
            <div className={styles.placeholder}>
              Game Canvas Placeholder
              <br />
              Assets loaded: {assets ? 'Yes' : 'No'}
            </div>
          </main>
        </div>
      </AssetProvider>
    </GameProvider>
  );
}
