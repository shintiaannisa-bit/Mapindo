import { User } from '../types';
import { storage } from './storage';

export const authService = {
  login(identifier: string, password: string): User {
    const normalized = identifier.trim().toLowerCase();
    const users = storage.getUsers();
    const found = users.find(
      (u) =>
        (u.email.toLowerCase() === normalized ||
          u.phone.replace(/\s+/g, '') === normalized.replace(/\s+/g, '')) &&
        u.password === password
    );
    if (!found) {
      throw new Error('Invalid email/phone or password.');
    }
    storage.setSessionUserId(found.id);
    return found;
  },

  register(payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }): User {
    const users = storage.getUsers();
    const exists = users.some(
      (u) => u.email.toLowerCase() === payload.email.trim().toLowerCase()
    );
    if (exists) {
      throw new Error('An account with this email already exists.');
    }
    const newUser: User = {
      id: `user-${Date.now()}`,
      name: payload.name.trim(),
      email: payload.email.trim().toLowerCase(),
      phone: payload.phone.trim(),
      password: payload.password,
      role: 'customer',
      savedPaymentMethods: [],
    };
    storage.setUsers([...users, newUser]);
    storage.setSessionUserId(newUser.id);
    return newUser;
  },

  getCurrentUser(): User | null {
    const id = storage.getSessionUserId();
    if (!id) return null;
    return storage.getUsers().find((u) => u.id === id) ?? null;
  },

  updateProfile(userId: string, updates: Partial<Pick<User, 'name' | 'email' | 'phone' | 'savedPaymentMethods'>>): User {
    const users = storage.getUsers();
    const idx = users.findIndex((u) => u.id === userId);
    if (idx === -1) throw new Error('User not found.');
    const updated = { ...users[idx], ...updates };
    users[idx] = updated;
    storage.setUsers(users);
    return updated;
  },

  logout(): void {
    storage.setSessionUserId(null);
  },
};
