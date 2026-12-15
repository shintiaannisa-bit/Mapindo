import { User } from '../types';
import { storage } from './storage';
import { getApiUrl } from '../config/api';

type Reply = {
  user?: User;
  sessionToken?: string;
  error?: string;
  message?: string;
  valid?: boolean;
  simulatedEmail?: { resetPath: string; to: string; expiresInMinutes: number };
};

export async function requestAuth(action: string, body: object): Promise<Reply> {
  const response = await fetch(getApiUrl() + '?resource=auth_' + action, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data: Reply = await response.json().catch(() => {
    throw new Error('The PHP API did not return JSON.');
  });
  if (!response.ok || data.error) {
    throw new Error(data.error || 'Authentication request failed.');
  }
  return data;
}

const key = 'mapindo_auth_token';

function token() {
  return sessionStorage.getItem(key) || localStorage.getItem(key);
}

function clear() {
  sessionStorage.removeItem(key);
  localStorage.removeItem(key);
  storage.setSessionUserId(null);
}

async function signIn(action: string, payload: object, remember: boolean) {
  const data = await requestAuth(action, payload);
  if (!data.user || !data.sessionToken) throw new Error('Incomplete login response.');
  clear();
  (remember ? localStorage : sessionStorage).setItem(key, data.sessionToken);
  storage.setSessionUserId(data.user.id);
  storage.upsertUserCache(data.user);
  return data.user;
}

export const authService = {
  login(identifier: string, password: string, remember = true) {
    return signIn('login', { identifier, password }, remember);
  },

  register(payload: { name: string; email: string; phone: string; password: string }) {
    return signIn('register', payload, true);
  },

  async getCurrentUser() {
    const sessionToken = token();
    if (!sessionToken) return null;
    try {
      const data = await requestAuth('session', { sessionToken });
      if (data.user) {
        storage.upsertUserCache(data.user);
        storage.setSessionUserId(data.user.id);
        return data.user;
      }
      clear();
      return null;
    } catch {
      clear();
      return null;
    }
  },

  updateProfile(
    userId: string,
    updates: Partial<Pick<User, 'name' | 'email' | 'phone' | 'savedPaymentMethods'>>
  ): User {
    const users = storage.getUsers();
    const idx = users.findIndex((u) => u.id === userId);
    if (idx === -1) throw new Error('User not found.');
    const updated = { ...users[idx], ...updates };
    users[idx] = updated;
    storage.setUsers(users, true);
    void storage.saveUsersToBackend([updated]).catch((err) => {
      console.warn('[MySQL Sync] Failed to save profile update:', err);
    });
    return updated;
  },

  logout() {
    const sessionToken = token();
    clear();
    if (sessionToken) {
      void requestAuth('logout', { sessionToken }).catch(() => undefined);
    }
  },
};
