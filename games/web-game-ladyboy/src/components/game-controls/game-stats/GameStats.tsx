import { useEffect } from 'react';

import { useLadyboyStore } from '@/store/useLadyboyStore';

import { useGameClient, useGameStore } from '@wtfstudios/game-ui';

import styles from './GameStats.module.css';

export default function GameStats() {
  const balance = useGameStore((s) => s.balance);
  const betAmount = useLadyboyStore((s) => s.betAmount);

  const client = useGameClient();
  const setBalance = useGameStore((s) => s.setBalance);

  useEffect(() => {
    client.getBalance().then((data) => {
      setBalance(data.balance);
    });
  }, []);

  return (
    <div className={styles.gameStatsWrapper}>
      {/* Bet Amount */}
      <div className={styles.gameStatsContainer}>
        <div className={styles.betStatsContainer}>
          BET <span className={styles.statValue}>${betAmount.toFixed(2)}</span>
        </div>
      </div>
      {/* Balance */}
      <div className={styles.gameStatsContainer}>
        <div className={styles.creditStatsContainer}>
          CREDIT{' '}
          <span className={styles.statValue}>${balance?.toFixed(2)}</span>
        </div>
      </div>
    </div>
  );
}
