import { useCallback, useState } from 'react';

import { getMultiplierColor } from '@/lib/gameLogic';
import { NotificationPill } from '@/lib/pixiTypes';

export function useNotifications() {
  const [notifications, setNotifications] = useState<NotificationPill[]>([]);

  const addNotification = useCallback(
    (multiplier: number, winAmount: number) => {
      const newNotif: NotificationPill = {
        multiplier,
        winAmount,
        borderColor: getMultiplierColor(multiplier),
      };

      setNotifications((prev) => [...prev, newNotif]);

      // Auto-remove after animation
      setTimeout(() => {
        setNotifications((prev) => prev.slice(1));
      }, 3000);
    },
    [],
  );

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  return {
    notifications,
    addNotification,
    clearNotifications,
  };
}
