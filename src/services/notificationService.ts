import { AppNotification } from '../types';
import { storage } from './storage';

export const notificationService = {
  getByUser(userId: string): AppNotification[] {
    return storage
      .getNotifications()
      .filter((n) => n.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  markAsRead(id: string): void {
    const all = storage.getNotifications().map((n) =>
      n.id === id ? { ...n, read: true } : n
    );
    storage.setNotifications(all);
  },

  markAllRead(userId: string): void {
    const all = storage.getNotifications().map((n) =>
      n.userId === userId ? { ...n, read: true } : n
    );
    storage.setNotifications(all);
  },
};
