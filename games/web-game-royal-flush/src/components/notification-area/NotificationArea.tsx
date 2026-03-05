'use client';

import { useMobileDetect } from '@/hooks/useMobileDetect';
import { useNotificationStore } from '@/store/useNotificationStore';

import styles from './NotificationArea.module.css';

export default function NotificationArea() {
  const { isMobile } = useMobileDetect();

  const visibleNotifications = useNotificationStore(
    (s) => s.visibleNotifications,
  );

  const getMaxHeight = () => {
    if (isMobile) {
      return 'max(150px, min(calc(100dvh - 350px), calc(100% - 200px)))';
    }

    return 'min(calc(100dvh - 240px), calc(100% - 200px), 400px)';
  };

  return (
    <div
      className={styles.container}
      style={{
        maxHeight: getMaxHeight(),
      }}
    >
      {visibleNotifications.map((notif) => (
        <div
          key={notif.id}
          className={`${styles.pill} ${notif.fading ? styles.fade : ''}`}
          style={{
            borderColor: notif.borderColor,
            boxShadow: notif.fading
              ? 'none'
              : `0 0 15px ${notif.borderColor}60`,
          }}
        >
          <span style={{ color: notif.borderColor }}>
            {notif.multiplier.toFixed(1)}x
          </span>

          <span className={styles.amount}>${notif.winAmount.toFixed(2)}</span>
        </div>
      ))}
    </div>
  );
}
