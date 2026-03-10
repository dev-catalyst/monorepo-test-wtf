'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

import { useMobileDetect } from '@/hooks/useMobileDetect';
import { getMultiplierColor } from '@/lib/gameLogic';
import { useFlushStore } from '@/store/useRoyalFlushStore';

import styles from './NotificationArea.module.css';

interface VisibleNotif {
  id: string;
  multiplier: number;
  winAmount: number;
  fading: boolean;
}

export default function NotificationArea() {
  const { isMobile } = useMobileDetect();

  const { rounds } = useFlushStore();

  const completedRounds = useMemo(
    () => Object.values(rounds).filter((r) => r.status === 'completed'),
    [rounds],
  );

  const [visibleNotifications, setVisibleNotifications] = useState<
    VisibleNotif[]
  >([]);

  const processed = useRef<Set<string>>(new Set());

  /* ===============================
     Detect new completed rounds
  =============================== */

  useEffect(() => {
    for (const round of completedRounds) {
      if (processed.current.has(round.roundId)) continue;

      processed.current.add(round.roundId);

      const notif: VisibleNotif = {
        id: round.roundId,
        multiplier: round.multiplier,
        winAmount: round.winAmount,
        fading: false,
      };

      setVisibleNotifications((prev) => [notif, ...prev]);

      /* Start fading after 3s */

      setTimeout(() => {
        setVisibleNotifications((prev) =>
          prev.map((n) => (n.id === notif.id ? { ...n, fading: true } : n)),
        );

        /* Remove after fade */

        setTimeout(() => {
          setVisibleNotifications((prev) =>
            prev.filter((n) => n.id !== notif.id),
          );
        }, 500);
      }, 3000);
    }
  }, [completedRounds]);

  /* ===============================
     Responsive height
  =============================== */

  const getMaxHeight = () => {
    if (isMobile) {
      return 'max(150px, min(calc(100dvh - 350px), calc(100% - 200px)))';
    }

    return 'min(calc(100dvh - 240px), calc(100% - 200px), 400px)';
  };

  /* ===============================
     Render
  =============================== */

  return (
    <div className={styles.container} style={{ maxHeight: getMaxHeight() }}>
      {visibleNotifications.map((notif) => {
        const color = getMultiplierColor(notif.multiplier);

        return (
          <div
            key={notif.id}
            className={`${styles.pill} ${notif.fading ? styles.fade : ''}`}
            style={{
              borderColor: color,
              boxShadow: notif.fading ? 'none' : `0 0 15px ${color}60`,
            }}
          >
            <span style={{ color }}>{notif.multiplier.toFixed(1)}x</span>

            <span className={styles.amount}>${notif.winAmount.toFixed(2)}</span>
          </div>
        );
      })}
    </div>
  );
}
