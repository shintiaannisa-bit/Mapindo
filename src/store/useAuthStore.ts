import { create } from 'zustand';
import { authService } from '../services/authService';
import { User } from '../types';

interface AuthState {
  user: User | null;
  isLoading: boolean;
  initAuth: () => Promise<void>;
  login: (identifier: string, password: string) => Promise<User>;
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
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isLoading: true,

  initAuth: async () => {
    const user = await authService.getCurrentUser();
    set({ user, isLoading: false });
  },

  login: async (identifier, password) => {
    const user = await authService.login(identifier, password);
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
    const updated = authService.updateProfile(current.id, updates);
    set({ user: updated });
    return updated;
  },

  logout: async () => {
    await authService.logout();
    set({ user: null });
  },
}));
