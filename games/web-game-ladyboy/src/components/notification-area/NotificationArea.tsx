'use client';

import { useEffect, useRef, useState } from 'react';

import { getMultiplierColor } from '@/lib/gameLogic';
import {
  selectCompletedLadyboyRounds,
  useLadyboyStore,
} from '@/store/useLadyboyStore';

import { useMobileDetect } from '@wtfstudios/game-ui';

import styles from './NotificationArea.module.css';

interface VisibleNotif {
  id: string;
  multiplier: number;
  winAmount: number;
  fading: boolean;
}

export default function NotificationArea() {
  const { isMobile } = useMobileDetect();

  const completedRounds = useLadyboyStore(selectCompletedLadyboyRounds);

  const [visibleNotifications, setVisibleNotifications] = useState<
    VisibleNotif[]
  >([]);

  const processed = useRef<Set<string>>(new Set());
  const timeoutIds = useRef<Set<NodeJS.Timeout>>(new Set());
  const MAX_VISIBLE_NOTIFICATIONS = isMobile ? 9 : 12;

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

      const fadeTimeoutId = setTimeout(() => {
        setVisibleNotifications((prev) =>
          prev.map((n) => (n.id === notif.id ? { ...n, fading: true } : n)),
        );

        /* Remove after fade */

        const removeTimeoutId = setTimeout(() => {
          setVisibleNotifications((prev) =>
            prev.filter((n) => n.id !== notif.id),
          );
          timeoutIds.current.delete(removeTimeoutId);
        }, 500);

        timeoutIds.current.add(removeTimeoutId);
        timeoutIds.current.delete(fadeTimeoutId);
      }, 3000);

      timeoutIds.current.add(fadeTimeoutId);
    }
  }, [completedRounds]);

  // Cleanup: clear all pending timeouts on unmount only
  useEffect(() => {
    const ids = timeoutIds.current;
    return () => {
      ids.forEach((id) => clearTimeout(id));
      ids.clear();
    };
  }, []);

  /* ===============================
     Render
  =============================== */

  return (
    <div className={styles.container}>
      {visibleNotifications.slice(0, MAX_VISIBLE_NOTIFICATIONS).map((notif) => {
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
