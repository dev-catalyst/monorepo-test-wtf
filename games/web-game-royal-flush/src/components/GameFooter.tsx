'use client';

import styles from './GameFooter.module.css';
import { GameControls } from './game-controls';

export function GameFooter() {
  return (
    <footer className={styles.footer}>
      <GameControls />
    </footer>
  );
}
