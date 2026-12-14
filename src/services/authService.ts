import { getApiUrl } from '../config/api';
import { User } from '../types';
import { storage } from './storage';

const API_URL = getApiUrl();

async function postAuth<T>(resource: string, body: Record<string, unknown>): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}?resource=${resource}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error('Unable to reach authentication server. Please try again.');
  }

  const rawText = await res.text();
  let data: Record<string, unknown> = {};
  try {
    data = rawText ? (JSON.parse(rawText) as Record<string, unknown>) : {};
  } catch {
    throw new Error('Authentication server returned an invalid response. Please try again.');
  }

  if (!res.ok) {
    const message =
      typeof data.error === 'string' && data.error
        ? data.error
        : 'Authentication request failed.';
    throw new Error(message);
  }
  return data as T;
}

export interface SimulatedResetEmail {
  to: string;
  toName: string;
  subject: string;
  resetPath: string;
  expiresInMinutes: number;
  sentAt: string;
}

export const authService = {
  async login(identifier: string, password: string): Promise<User> {
    const data = await postAuth<{ user: User; sessionToken: string }>('auth_login', {
      identifier,
      password,
    });
    storage.setSessionUserId(data.user.id);
    storage.setSessionToken(data.sessionToken);

    const users = storage.getUsers();
    const exists = users.some((u) => u.id === data.user.id);
    if (exists) {
      storage.setUsers(users.map((u) => (u.id === data.user.id ? data.user : u)));
    } else {
      storage.setUsers([...users, data.user]);
    }
    return data.user;
  },

  async register(payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }): Promise<User> {
    const data = await postAuth<{ user: User; sessionToken: string }>('auth_register', payload);
    storage.setSessionUserId(data.user.id);
    storage.setSessionToken(data.sessionToken);

    const users = storage.getUsers();
    storage.setUsers([...users, data.user]);
    return data.user;
  },

  async getCurrentUser(): Promise<User | null> {
    const token = storage.getSessionToken();
    if (!token) {
      storage.setSessionUserId(null);
      return null;
    }
    try {
      const data = await postAuth<{ user: User }>('auth_session', { sessionToken: token });
      storage.setSessionUserId(data.user.id);
      return data.user;
    } catch {
      storage.setSessionToken(null);
      storage.setSessionUserId(null);
      return null;
    }
  },

  async requestPasswordReset(email: string): Promise<{
    message: string;
    demoMode?: boolean;
    simulatedEmail?: SimulatedResetEmail;
  }> {
    return postAuth<{
      success: boolean;
      message: string;
      demoMode?: boolean;
      simulatedEmail?: SimulatedResetEmail;
    }>('auth_forgot_password', {
      email,
    });
  },

  async validateResetToken(token: string): Promise<boolean> {
    try {
      const data = await postAuth<{ valid: boolean }>('auth_validate_reset_token', {
        token,
      });
      return Boolean(data.valid);
    } catch {
      return false;
    }
  },

  async resetPassword(payload: {
    token: string;
    newPassword: string;
    confirmPassword: string;
  }): Promise<{ message: string }> {
    return postAuth<{ success: boolean; message: string }>('auth_reset_password', payload);
  },

  updateProfile(
    userId: string,
    updates: Partial<
      Pick<
        User,
        'name' | 'email' | 'phone' | 'savedPaymentMethods' | 'points' | 'totalEarnedPoints'
      >
    >
  ): User {
    const users = storage.getUsers();
    const idx = users.findIndex((u) => u.id === userId);
    if (idx === -1) throw new Error('User not found.');
    const updated = { ...users[idx], ...updates };
    users[idx] = updated;
    storage.setUsers(users);
    return updated;
  },

  async logout(): Promise<void> {
    const token = storage.getSessionToken();
    storage.setSessionToken(null);
    storage.setSessionUserId(null);
    if (token) {
      await postAuth('auth_logout', { sessionToken: token }).catch(() => undefined);
    }
  },
};
