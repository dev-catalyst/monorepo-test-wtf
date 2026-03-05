import { NotificationPill } from '@/lib/types';
import { create } from 'zustand';

export interface VisibleNotification extends NotificationPill {
  id: string;
  fading: boolean;
}

interface NotificationStore {
  visibleNotifications: VisibleNotification[];
  addNotification: (notif: NotificationPill) => void;
  fadeNotification: (id: string) => void;
  removeNotification: (id: string) => void;
}

export const useNotificationStore = create<NotificationStore>((set) => ({
  visibleNotifications: [],

  addNotification: (notif) => {
    const id = Date.now().toString();

    const newNotif: VisibleNotification = {
      ...notif,
      id,
      fading: false,
    };

    set((state) => ({
      visibleNotifications: [newNotif, ...state.visibleNotifications],
    }));

    setTimeout(() => {
      set((state) => ({
        visibleNotifications: state.visibleNotifications.map((n) =>
          n.id === id ? { ...n, fading: true } : n,
        ),
      }));
    }, 3000);

    setTimeout(() => {
      set((state) => ({
        visibleNotifications: state.visibleNotifications.filter(
          (n) => n.id !== id,
        ),
      }));
    }, 3500);
  },

  fadeNotification: (id) =>
    set((state) => ({
      visibleNotifications: state.visibleNotifications.map((n) =>
        n.id === id ? { ...n, fading: true } : n,
      ),
    })),

  removeNotification: (id) =>
    set((state) => ({
      visibleNotifications: state.visibleNotifications.filter(
        (n) => n.id !== id,
      ),
    })),
}));
