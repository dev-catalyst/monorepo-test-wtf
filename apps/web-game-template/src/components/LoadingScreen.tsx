'use client';

import styles from './LoadingScreen.module.css';

export function LoadingScreen() {
  return (
    <div className={styles.backdrop}>
      <div className={styles.container}>
        <div className={styles.spinner}>
          <div className={styles.ring} />
          <div className={styles.dot} />
        </div>
        <p className={styles.text}>Loading game...</p>
      </div>
    </div>
  );
}
