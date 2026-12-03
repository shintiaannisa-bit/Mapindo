import { create } from 'zustand';
import { authService } from '../services/authService';
import { User } from '../types';

interface AuthState {
  user: User | null;
  isLoading: boolean;
  initAuth: () => void;
  login: (identifier: string, password: string) => User;
  register: (payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }) => User;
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

  initAuth: () => {
    const user = authService.getCurrentUser();
    set({ user, isLoading: false });
  },

  login: (identifier, password) => {
    const user = authService.login(identifier, password);
    set({ user });
    return user;
  },

  register: (payload) => {
    const user = authService.register(payload);
    set({ user });
    return user;
  },

  updateProfile: (updates) => {
    const current = get().user;
    if (!current) throw new Error('Not authenticated.');
    const updated = authService.updateProfile(current.id, updates);
    set({ user: updated });
    return updated;
  },

  logout: () => {
    authService.logout();
    set({ user: null });
  },
}));