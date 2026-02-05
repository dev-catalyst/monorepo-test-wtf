'use client';

import Image from 'next/image';

import { ASSETS } from '../lib/constants';
import styles from './LoadingScreen.module.css';

interface LoadingScreenProps {
  progress: number;
  error?: string | null;
  onRetryClick?: () => void;
}

export function LoadingScreen({
  progress,
  error,
  onRetryClick,
}: LoadingScreenProps) {
  return (
    <div className={styles.backdrop}>
      <div className={styles.container}>
        <Image
          src={ASSETS.LOGO}
          alt="Royal Flush"
          width={260}
          height={130}
          className={styles.logo}
          priority
        />

        <div className={styles.loadingArea}>
          {error ? (
            <div className={styles.errorContainer}>
              <span className={styles.errorText}>{error}</span>
              {onRetryClick && (
                <button className={styles.retryButton} onClick={onRetryClick}>
                  Retry
                </button>
              )}
            </div>
          ) : (
            <div className={styles.progressContainer}>
              <span className={styles.loadingText}>Loading</span>
              <div className={styles.progressTrack}>
                <div
                  className={styles.progressBar}
                  style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
