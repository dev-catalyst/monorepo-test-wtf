'use client';

import styles from './GameHeader.module.css';

export function GameHeader() {
  return (
    <header className={styles.header}>
      <span className={styles.name}>Plinko</span>
    </header>
  );
}
