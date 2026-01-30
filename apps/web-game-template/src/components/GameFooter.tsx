'use client';

import { selectCanPlaceBet, usePlinkoStore } from '@/store/usePlinkoStore';

import { Balance, Bet, BetPlacedResult } from '@wtfstudios/game-client/react';
import { useGameClient, useGameStore } from '@wtfstudios/game-ui';

import styles from './GameFooter.module.css';

export function GameFooter() {
  const client = useGameClient();
  const balance = useGameStore((s) => s.balance);
  const currency = useGameStore((s) => s.currency);
  const setBalance = useGameStore((s) => s.setBalance);

  const addRound = usePlinkoStore((s) => s.addRound);
  const canPlaceBet = usePlinkoStore(selectCanPlaceBet);

  const handleBetPlaced = (result: BetPlacedResult) => {
    addRound(result.roundId, result.betAmount);
  };

  return (
    <footer className={styles.footer}>
      <Balance
        balance={balance}
        currency={currency}
        client={client}
        onBalanceUpdate={setBalance}
        className={styles.balance}
      />
      <Bet
        balance={balance}
        currency={currency}
        client={client}
        onBetPlaced={handleBetPlaced}
        onBalanceUpdate={setBalance}
        disabled={!canPlaceBet}
        compact
        className={styles.bet}
      />
    </footer>
  );
}
