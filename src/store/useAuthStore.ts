import { create } from 'zustand';
import { authService } from '../services/authService';
import { storage } from '../services/storage';
import { User } from '../types';
import { useAppStore } from './useAppStore';
import { useBookingDraftStore } from './useBookingDraftStore';

interface AuthState {
  user: User | null;
  isLoading: boolean;
  initAuth: () => void;
  login: (identifier: string, password: string, remember?: boolean) => Promise<User>;
  register: (payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }) => Promise<User>;
  updateProfile: (
    updates: Partial<
      Pick<
        User,
        | 'name'
        | 'email'
        | 'phone'
        | 'savedPaymentMethods'
        | 'points'
        | 'totalEarnedPoints'
      >
    >
  ) => User;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isLoading: true,

  initAuth: async () => {
    const user = await authService.getCurrentUser();
    set({ user, isLoading: false });
  },

  login: async (identifier, password, remember) => {
    const user = await authService.login(identifier, password, remember);
    set({ user });
    return user;
  },

  register: async (payload) => {
    const user = await authService.register(payload);
    set({ user });
    return user;
  },

  updateProfile: (updates) => {
    const current = get().user;
    if (!current) throw new Error('Not authenticated.');
    storage.upsertUserCache(current);
    const updated = authService.updateProfile(current.id, updates);
    set({ user: updated });
    return updated;
  },

  logout: () => {
    authService.logout();
    useAppStore.getState().clearStoreData();
    useBookingDraftStore.getState().resetDraft();
    set({ user: null });
  },
}));