import { useEffect, useState } from 'react';

import { useMobileDetect } from '@/hooks/useMobileDetect';
import { NotificationPill } from '@/lib/types';

import styles from './NotificationArea.module.css';

interface NotificationAreaProps {
  notifications: NotificationPill[];
}

type VisibleNotification = NotificationPill & {
  id: string;
  fading: boolean;
};

export default function NotificationArea({
  notifications,
}: NotificationAreaProps) {
  const { isMobile } = useMobileDetect();

  const [visibleNotifications, setVisibleNotifications] = useState<
    VisibleNotification[]
  >([]);

  useEffect(() => {
    if (notifications.length > 0) {
      const latest = notifications[notifications.length - 1];

      const notif: VisibleNotification = {
        ...latest,
        id: Date.now().toString(),
        fading: false,
      };

      setTimeout(() => {
        setVisibleNotifications((prev) => {
          const newNotifs = [notif, ...prev];

          setTimeout(() => {
            setVisibleNotifications((prevState) =>
              prevState.map((n) =>
                n.id === notif.id ? { ...n, fading: true } : n,
              ),
            );

            setTimeout(() => {
              setVisibleNotifications((prevState) =>
                prevState.filter((n) => n.id !== notif.id),
              );
            }, 500);
          }, 3000);

          return newNotifs;
        });
      }, 0);
    }
  }, [notifications]);

  const getMaxHeight = () => {
    if (isMobile) {
      return 'max(150px, min(calc(100dvh - 350px), calc(100% - 200px)))';
    }
    return 'min(calc(100dvh - 240px), calc(100% - 200px), 400px)';
  };

  return (
    <div className={styles.container} style={{ maxHeight: getMaxHeight() }}>
      {visibleNotifications.map((notif) => (
        <div
          key={notif.id}
          className={`${styles.notificationPill} ${
            notif.fading ? styles.fading : styles.visible
          }`}
          style={{
            borderColor: notif.borderColor,
            boxShadow: notif.fading
              ? 'none'
              : `0 0 15px ${notif.borderColor}60`,
          }}
        >
          <span
            className={styles.multiplier}
            style={{ color: notif.borderColor }}
          >
            {notif.multiplier.toFixed(1)}x
          </span>

          <span className={styles.winAmount}>
            ${notif.winAmount.toFixed(2)}
          </span>
        </div>
      ))}
    </div>
  );
}
