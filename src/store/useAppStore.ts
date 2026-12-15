import { create } from 'zustand';
import { bookingService } from '../services/bookingService';
import { notificationService } from '../services/notificationService';
import { storage } from '../services/storage';
import { vehicleService } from '../services/vehicleService';
import {
  AppNotification,
  Booking,
  BookingStatus,
  DamageItem,
  PaymentMethodType,
  QCResult,
  QuoteAddOn,
  QuoteLineItem,
  ToastMessage,
  Vehicle,
} from '../types';

async function persistBookingMutation(mutate: () => Booking): Promise<Booking> {
  const prevBookings = storage.getBookings();
  const prevNotifs = storage.getNotifications();
  const prevNotifIds = new Set(prevNotifs.map((n) => n.id));

  const booking = storage.runWithoutAutoSync(mutate);
  const newNotifs = storage.getNotifications().filter((n) => !prevNotifIds.has(n.id));

  try {
    await storage.saveBookingsToBackend([booking]);
    if (newNotifs.length > 0) {
      await storage.saveNotificationsToBackend(newNotifs);
    }
    return booking;
  } catch (err) {
    storage.setBookings(prevBookings, true);
    storage.setNotifications(prevNotifs, true);
    throw err;
  }
}

interface AppState {
  bookings: Booking[];
  vehicles: Vehicle[];
  notifications: AppNotification[];
  toasts: ToastMessage[];
  loadUserData: (userId: string) => Promise<void>;
  loadAllBookings: () => Promise<void>;
  clearStoreData: () => void;
  addToast: (type: ToastMessage['type'], message: string) => void;
  removeToast: (id: string) => void;

  // Vehicle CRUD
  createVehicle: (vehicle: Omit<Vehicle, 'id'>) => Vehicle;
  updateVehicle: (id: string, updates: Partial<Omit<Vehicle, 'id' | 'userId'>>) => Vehicle;
  deleteVehicle: (id: string) => void;

  // Quote & Booking actions
  createBooking: (payload: {
    userId: string;
    customerName: string;
    vehicle: Booking['vehicle'];
    serviceIds: string[];
    serviceLabel: string;
    scheduledDate: string;
    scheduledTime: string;
    damageItems: DamageItem[];
    accuracyConfirmed: boolean;
  }) => Promise<Booking>;
  sendQuote: (params: {
    bookingId: string;
    items: QuoteLineItem[];
    addOns: QuoteAddOn[];
    discountPercent: number;
    adminNote: string;
  }) => Promise<Booking>;
  requestMorePhotos: (bookingId: string, reason: string) => Promise<Booking>;
  addCustomerPhotos: (bookingId: string, itemId: string, photos: string[]) => Promise<Booking>;
  approveQuote: (bookingId: string) => Promise<Booking>;
  declineQuote: (bookingId: string, reason?: string) => Promise<Booking>;

  // Repair & Inspection actions
  updateRepairProgress: (params: {
    bookingId: string;
    stage: BookingStatus;
    note?: string;
    photoUrl?: string;
    reason?: string;
  }) => Promise<Booking>;
  submitInspection: (params: {
    bookingId: string;
    passed: boolean;
    notes: string;
    checkedBy: string;
    rejectionReason?: string;
  }) => Promise<Booking>;
  submitQC: (params: { bookingId: string; qc: Omit<QCResult, 'checkedAt'> }) => Promise<Booking>;
  processPayment: (params: {
    bookingId: string;
    method: PaymentMethodType;
    provider?: string;
  }) => Promise<Booking>;
  submitReview: (params: {
    bookingId: string;
    userId: string;
    rating: number;
    comment: string;
  }) => Promise<Booking>;

  // Notifications
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: (userId: string) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  bookings: [],
  vehicles: [],
  notifications: [],
  toasts: [],

  loadUserData: async (userId) => {
    set({
      bookings: bookingService.getByUser(userId),
      vehicles: vehicleService.getByUser(userId),
      notifications: notificationService.getByUser(userId),
    });
    await Promise.all([
      storage.refreshBookings(),
      storage.refreshVehicles(),
      storage.refreshNotifications(),
    ]);
    set({
      bookings: bookingService.getByUser(userId),
      vehicles: vehicleService.getByUser(userId),
      notifications: notificationService.getByUser(userId),
    });
  },

  loadAllBookings: async () => {
    set({ bookings: bookingService.getAll() });
    await storage.refreshBookings();
    set({ bookings: bookingService.getAll() });
  },

  clearStoreData: () => {
    set({ bookings: [], vehicles: [], notifications: [] });
  },

  addToast: (type, message) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    set((s) => ({ toasts: [...s.toasts, { id, type, message }] }));
    setTimeout(() => {
      get().removeToast(id);
    }, 3500);
  },

  removeToast: (id) => {
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
  },

  createVehicle: (vehicle) => {
    const created = vehicleService.create(vehicle);
    set((s) => ({ vehicles: [created, ...s.vehicles] }));
    return created;
  },

  updateVehicle: (id, updates) => {
    const updated = vehicleService.update(id, updates);
    set((s) => ({
      vehicles: s.vehicles.map((v) => (v.id === id ? updated : v)),
    }));
    return updated;
  },

  deleteVehicle: (id) => {
    vehicleService.remove(id);
    set((s) => ({ vehicles: s.vehicles.filter((v) => v.id !== id) }));
  },

  createBooking: async (payload) => {
    const created = await persistBookingMutation(() => bookingService.createBooking(payload));
    set((s) => ({
      bookings: [created, ...s.bookings.filter((b) => b.id !== created.id)],
      notifications: notificationService.getByUser(payload.userId),
    }));
    return created;
  },

  sendQuote: async (params) => {
    const updated = await persistBookingMutation(() => bookingService.sendQuote(params));
    set((s) => ({
      bookings: s.bookings.map((b) => (b.id === updated.id ? updated : b)),
    }));
    return updated;
  },

  requestMorePhotos: async (bookingId, reason) => {
    const updated = await persistBookingMutation(() =>
      bookingService.requestMorePhotos(bookingId, reason)
    );
    set((s) => ({
      bookings: s.bookings.map((b) => (b.id === updated.id ? updated : b)),
    }));
    return updated;
  },

  addCustomerPhotos: async (bookingId, itemId, photos) => {
    const updated = await persistBookingMutation(() =>
      bookingService.addCustomerPhotos(bookingId, itemId, photos)
    );
    set((s) => ({
      bookings: s.bookings.map((b) => (b.id === updated.id ? updated : b)),
    }));
    return updated;
  },

  approveQuote: async (bookingId) => {
    const updated = await persistBookingMutation(() => bookingService.approveQuote(bookingId));
    set((s) => ({
      bookings: s.bookings.map((b) => (b.id === updated.id ? updated : b)),
      notifications: notificationService.getByUser(updated.userId),
    }));
    return updated;
  },

  declineQuote: async (bookingId, reason) => {
    const updated = await persistBookingMutation(() =>
      bookingService.declineQuote(bookingId, reason)
    );
    set((s) => ({
      bookings: s.bookings.map((b) => (b.id === updated.id ? updated : b)),
    }));
    return updated;
  },

  updateRepairProgress: async (params) => {
    const updated = await persistBookingMutation(() =>
      bookingService.updateRepairProgress(params)
    );
    set((s) => ({
      bookings: s.bookings.map((b) => (b.id === updated.id ? updated : b)),
    }));
    return updated;
  },

  submitInspection: async (params) => {
    const updated = await persistBookingMutation(() =>
      bookingService.submitInspection(params)
    );
    set((s) => ({
      bookings: s.bookings.map((b) => (b.id === updated.id ? updated : b)),
    }));
    return updated;
  },

  submitQC: async (params) => {
    const updated = await persistBookingMutation(() => bookingService.submitQC(params));
    set((s) => ({
      bookings: s.bookings.map((b) => (b.id === updated.id ? updated : b)),
    }));
    return updated;
  },

  processPayment: async (params) => {
    const updated = await persistBookingMutation(() => bookingService.processPayment(params));
    set((s) => ({
      bookings: s.bookings.map((b) => (b.id === updated.id ? updated : b)),
      notifications: notificationService.getByUser(updated.userId),
    }));
    return updated;
  },

  submitReview: async (params) => {
    const updated = await persistBookingMutation(() => bookingService.submitReview(params));
    set((s) => ({
      bookings: s.bookings.map((b) => (b.id === updated.id ? updated : b)),
    }));
    return updated;
  },

  markNotificationRead: (id) => {
    notificationService.markAsRead(id);
    set((s) => ({
      notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  },

  markAllNotificationsRead: (userId) => {
    notificationService.markAllRead(userId);
    set((s) => ({
      notifications: s.notifications.map((n) => ({ ...n, read: true })),
    }));
  },
}));
