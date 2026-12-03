import { create } from 'zustand';
import { bookingService } from '../services/bookingService';
import { notificationService } from '../services/notificationService';
import { vehicleService } from '../services/vehicleService';
import {
  AppNotification,
  Booking,
  BookingStatus,
  PaymentMethodType,
  QCResult,
  QuoteAddOn,
  QuoteLineItem,
  ToastMessage,
  Vehicle,
} from '../types';

interface AppState {
  bookings: Booking[];
  vehicles: Vehicle[];
  notifications: AppNotification[];
  toasts: ToastMessage[];
  loadUserData: (userId: string) => void;
  loadAllBookings: () => void;
  addToast: (type: ToastMessage['type'], message: string) => void;
  removeToast: (id: string) => void;

  // Vehicle CRUD
  createVehicle: (vehicle: Omit<Vehicle, 'id'>) => Vehicle;
  updateVehicle: (id: string, updates: Partial<Omit<Vehicle, 'id' | 'userId'>>) => Vehicle;
  deleteVehicle: (id: string) => void;

  // Quote & Booking actions
  sendQuote: (params: {
    bookingId: string;
    items: QuoteLineItem[];
    addOns: QuoteAddOn[];
    discountPercent: number;
    adminNote: string;
  }) => Booking;
  requestMorePhotos: (bookingId: string, reason: string) => Booking;
  addCustomerPhotos: (bookingId: string, itemId: string, photos: string[]) => Booking;
  approveQuote: (bookingId: string) => Booking;
  declineQuote: (bookingId: string, reason?: string) => Booking;

  // Repair & Inspection actions
  updateRepairProgress: (params: {
    bookingId: string;
    stage: BookingStatus;
    note?: string;
    photoUrl?: string;
    reason?: string;
  }) => Booking;
  submitInspection: (params: {
    bookingId: string;
    passed: boolean;
    notes: string;
    checkedBy: string;
    rejectionReason?: string;
  }) => Booking;
  submitQC: (params: { bookingId: string; qc: Omit<QCResult, 'checkedAt'> }) => Booking;
  processPayment: (params: {
    bookingId: string;
    method: PaymentMethodType;
    provider?: string;
  }) => Booking;
  submitReview: (params: {
    bookingId: string;
    userId: string;
    rating: number;
    comment: string;
  }) => Booking;

  // Notifications
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: (userId: string) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  bookings: [],
  vehicles: [],
  notifications: [],
  toasts: [],

  loadUserData: (userId) => {
    set({
      bookings: bookingService.getByUser(userId),
      vehicles: vehicleService.getByUser(userId),
      notifications: notificationService.getByUser(userId),
    });
  },

  loadAllBookings: () => {
    set({ bookings: bookingService.getAll() });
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

  sendQuote: (params) => {
    const updated = bookingService.sendQuote(params);
    set((s) => ({
      bookings: s.bookings.map((b) => (b.id === updated.id ? updated : b)),
    }));
    return updated;
  },

  requestMorePhotos: (bookingId, reason) => {
    const updated = bookingService.requestMorePhotos(bookingId, reason);
    set((s) => ({
      bookings: s.bookings.map((b) => (b.id === updated.id ? updated : b)),
    }));
    return updated;
  },

  addCustomerPhotos: (bookingId, itemId, photos) => {
    const updated = bookingService.addCustomerPhotos(bookingId, itemId, photos);
    set((s) => ({
      bookings: s.bookings.map((b) => (b.id === updated.id ? updated : b)),
    }));
    return updated;
  },

  approveQuote: (bookingId) => {
    const updated = bookingService.approveQuote(bookingId);
    set((s) => ({
      bookings: s.bookings.map((b) => (b.id === updated.id ? updated : b)),
      notifications: notificationService.getByUser(updated.userId),
    }));
    return updated;
  },

  declineQuote: (bookingId, reason) => {
    const updated = bookingService.declineQuote(bookingId, reason);
    set((s) => ({
      bookings: s.bookings.map((b) => (b.id === updated.id ? updated : b)),
    }));
    return updated;
  },

  updateRepairProgress: (params) => {
    const updated = bookingService.updateRepairProgress(params);
    set((s) => ({
      bookings: s.bookings.map((b) => (b.id === updated.id ? updated : b)),
    }));
    return updated;
  },

  submitInspection: (params) => {
    const updated = bookingService.submitInspection(params);
    set((s) => ({
      bookings: s.bookings.map((b) => (b.id === updated.id ? updated : b)),
    }));
    return updated;
  },

  submitQC: (params) => {
    const updated = bookingService.submitQC(params);
    set((s) => ({
      bookings: s.bookings.map((b) => (b.id === updated.id ? updated : b)),
    }));
    return updated;
  },

  processPayment: (params) => {
    const updated = bookingService.processPayment(params);
    set((s) => ({
      bookings: s.bookings.map((b) => (b.id === updated.id ? updated : b)),
      notifications: notificationService.getByUser(updated.userId),
    }));
    return updated;
  },

  submitReview: (params) => {
    const updated = bookingService.submitReview(params);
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
