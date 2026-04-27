'use client';

import { useEffect, useRef, useState } from 'react';

import { getMultiplierColor } from '@/lib/gameLogic';
import {
  selectCompletedFlushRounds,
  useFlushStore,
} from '@/store/useRoyalFlushStore';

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

  const completedRounds = useFlushStore(selectCompletedFlushRounds);

  const [visibleNotifications, setVisibleNotifications] = useState<
    VisibleNotif[]
  >([]);

  const processed = useRef<Set<string>>(new Set());
  const MAX_VISIBLE_NOTIFICATIONS = isMobile ? 9 : 12;
  const NOTIFICATION_FADE_TIMEOUT_DURATION =
    visibleNotifications.length >= MAX_VISIBLE_NOTIFICATIONS ? 2000 : 3000;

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
      }, NOTIFICATION_FADE_TIMEOUT_DURATION);
    }
  }, [completedRounds]);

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
            <span style={{ color }}>{notif.multiplier.toFixed(2)}x</span>

            <span className={styles.amount}>${notif.winAmount.toFixed(2)}</span>
          </div>
        );
      })}
    </div>
  );
}
