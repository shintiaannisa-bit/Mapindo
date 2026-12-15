import { getApiUrl } from '../config/api';
import {
  SEED_BOOKINGS,
  SEED_NOTIFICATIONS,
  SEED_SERVICES,
  SEED_USERS,
  SEED_VEHICLES,
} from '../data/seed';
import {
  AppNotification,
  Booking,
  Service,
  User,
  Vehicle,
} from '../types';

const API_URL = getApiUrl();

const KEYS = {
  USERS: 'mapindo_users_v2',
  VEHICLES: 'mapindo_vehicles_v2',
  SERVICES: 'mapindo_services_v2',
  BOOKINGS: 'mapindo_bookings_v2',
  NOTIFICATIONS: 'mapindo_notifications_v2',
  SESSION: 'mapindo_session_v2',
} as const;

type SyncResource = 'users' | 'vehicles' | 'bookings' | 'notifications';

const memoryCache = new Map<string, unknown>();
const quotaExceededKeys = new Set<string>();
let autoSyncSuppressed = false;

function isBrowserRuntime(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof fetch !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    !navigator.userAgent.includes('Node.js')
  );
}

function readKey<T>(key: string, fallback: T): T {
  if (quotaExceededKeys.has(key) && memoryCache.has(key)) {
    return memoryCache.get(key) as T;
  }
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      try {
        localStorage.setItem(key, JSON.stringify(fallback));
      } catch {
        quotaExceededKeys.add(key);
      }
      memoryCache.set(key, fallback);
      return fallback;
    }
    const parsed = JSON.parse(raw) as T;
    memoryCache.set(key, parsed);
    return parsed;
  } catch {
    if (memoryCache.has(key)) {
      return memoryCache.get(key) as T;
    }
    return fallback;
  }
}

function writeKey<T>(key: string, value: T): void {
  memoryCache.set(key, value);
  try {
    localStorage.setItem(key, JSON.stringify(value));
    quotaExceededKeys.delete(key);
  } catch (err) {
    quotaExceededKeys.add(key);
    console.warn(`[Storage] Failed to persist ${key} to localStorage:`, err);
  }
}

// Repair data lives only in memory and is discarded on session changes.
function repairToken() {
  return sessionStorage.getItem('mapindo_auth_token') || localStorage.getItem('mapindo_auth_token') || '';
}
let ownerToken = '';
const privateRows = new Map<string, unknown[]>();
function currentToken() {
  const token = repairToken();
  if (token !== ownerToken) {
    privateRows.clear();
    ownerToken = token;
  }
  return token;
}
if (isBrowserRuntime()) {
  try { localStorage.removeItem(KEYS.BOOKINGS); } catch { /* Storage disabled */ }
}
function privateRead<T>(key: string, seed: T[]): T[] {
  if (!isBrowserRuntime()) return readKey(key, seed);
  return currentToken() ? (privateRows.get(key) as T[] ?? []) : [];
}
function privateWrite<T>(key: string, rows: T[]) {
  if (!isBrowserRuntime()) writeKey(key, rows);
  else if (currentToken()) privateRows.set(key, rows);
}
async function refreshPrivate<T>(resource: 'bookings', key: string, seed: T[]): Promise<T[]> {
  if (!isBrowserRuntime()) return privateRead(key, seed);
  const token = currentToken();
  if (!token) return [];
  try {
    const res = await fetch(API_URL + '?resource=' + resource, {
      headers: { 'X-Mapindo-Session': token }, cache: 'no-store'
    });
    const rows = res.ok ? await res.json() : [];
    if (token !== currentToken()) return [];
    privateRows.set(key, Array.isArray(rows) ? rows : []);
  } catch {
    if (token === currentToken()) privateRows.delete(key);
  }
  return privateRead(key, seed);
}

async function postItemsToBackend<T>(resource: SyncResource, items: T[]): Promise<void> {
  if (!isBrowserRuntime() || items.length === 0) return;
  const res = await fetch(`${API_URL}?resource=${resource}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json',
      ...((resource === 'bookings') && { 'X-Mapindo-Session': currentToken() }) },
    body: JSON.stringify({ items }),
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string; success?: boolean };
  if (!res.ok || data.error) {
    throw new Error(data.error || `Failed to save ${resource} to server (HTTP ${res.status}).`);
  }
}

function syncToBackend<T>(resource: SyncResource, items: T[]): void {
  if (!isBrowserRuntime() || items.length === 0) return;
  void postItemsToBackend(resource, items).catch((err) => {
    console.warn(`[MySQL Sync] Gagal menyimpan ${resource}:`, err);
  });
}

function findChangedItems<T extends { id: string }>(prev: T[], next: T[]): T[] {
  const prevMap = new Map(prev.map((item) => [item.id, item]));
  return next.filter((item) => {
    const oldItem = prevMap.get(item.id);
    if (!oldItem) return true;
    return oldItem !== item && JSON.stringify(oldItem) !== JSON.stringify(item);
  });
}

async function pullFromBackend<T>(
  resource: SyncResource,
  storageKey: string,
  seedFallback: T[],
  seedIfEmpty: boolean
): Promise<T[]> {
  if (!isBrowserRuntime()) {
    return readKey<T[]>(storageKey, seedFallback);
  }
  try {
    const res = await fetch(`${API_URL}?resource=${resource}`);
    if (!res.ok) {
      return readKey<T[]>(storageKey, seedFallback);
    }
    const remoteData = (await res.json()) as T[];
    if (Array.isArray(remoteData)) {
      if (remoteData.length > 0) {
        writeKey(storageKey, remoteData);
        return remoteData;
      }
      if (seedIfEmpty) {
        const currentLocal = readKey<T[]>(storageKey, seedFallback);
        if (currentLocal.length > 0) {
          await postItemsToBackend(resource, currentLocal).catch(() => undefined);
          return currentLocal;
        }
      }
      writeKey(storageKey, remoteData);
      return remoteData;
    }
  } catch (err) {
    console.warn(`[MySQL Sync] Menggunakan cache lokal untuk ${resource}:`, err);
  }
  return readKey<T[]>(storageKey, seedFallback);
}

const initialSyncPromise: Promise<void> = isBrowserRuntime()
  ? Promise.all([
      pullFromBackend('users', KEYS.USERS, SEED_USERS, true),
      pullFromBackend('vehicles', KEYS.VEHICLES, SEED_VEHICLES, true),
      pullFromBackend('notifications', KEYS.NOTIFICATIONS, SEED_NOTIFICATIONS, true),
    ]).then(() => undefined)
  : Promise.resolve();

export const storage = {
  ensureInitialSync: (): Promise<void> => initialSyncPromise,

  runWithoutAutoSync: <T>(fn: () => T): T => {
    const prev = autoSyncSuppressed;
    autoSyncSuppressed = true;
    try {
      return fn();
    } finally {
      autoSyncSuppressed = prev;
    }
  },

  getUsers: (): User[] => readKey<User[]>(KEYS.USERS, SEED_USERS),
  setUsers: (users: User[], skipSync = false) => {
    const prev = readKey<User[]>(KEYS.USERS, SEED_USERS);
    writeKey(KEYS.USERS, users);
    if (!skipSync && !autoSyncSuppressed) {
      const changed = findChangedItems(prev, users);
      syncToBackend('users', changed.length > 0 ? changed : users);
    }
  },
  upsertUserCache: (user: User) => {
    const users = readKey<User[]>(KEYS.USERS, SEED_USERS);
    const idx = users.findIndex((u) => u.id === user.id);
    const next = idx === -1 ? [...users, user] : users.map((u, i) => (i === idx ? { ...u, ...user } : u));
    writeKey(KEYS.USERS, next);
  },
  refreshUsers: async (): Promise<User[]> => {
    await initialSyncPromise;
    return pullFromBackend('users', KEYS.USERS, SEED_USERS, false);
  },
  saveUsersToBackend: (items: User[]): Promise<void> => postItemsToBackend('users', items),

  getVehicles: (): Vehicle[] => readKey<Vehicle[]>(KEYS.VEHICLES, SEED_VEHICLES),
  setVehicles: (vehicles: Vehicle[], skipSync = false) => {
    const prev = readKey<Vehicle[]>(KEYS.VEHICLES, SEED_VEHICLES);
    writeKey(KEYS.VEHICLES, vehicles);
    if (!skipSync && !autoSyncSuppressed) {
      const changed = findChangedItems(prev, vehicles);
      syncToBackend('vehicles', changed);
    }
  },
  refreshVehicles: async (): Promise<Vehicle[]> => {
    await initialSyncPromise;
    return pullFromBackend('vehicles', KEYS.VEHICLES, SEED_VEHICLES, false);
  },
  saveVehiclesToBackend: (items: Vehicle[]): Promise<void> => postItemsToBackend('vehicles', items),
  deleteVehicleFromBackend: async (id: string): Promise<void> => {
    if (!isBrowserRuntime()) return;
    const res = await fetch(`${API_URL}?resource=vehicles&action=delete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok || data.error) {
      throw new Error(data.error || 'Failed to delete vehicle from server.');
    }
  },

  getServices: (): Service[] => readKey<Service[]>(KEYS.SERVICES, SEED_SERVICES),

  getBookings: (): Booking[] => privateRead<Booking>(KEYS.BOOKINGS, SEED_BOOKINGS),
  setBookings: (bookings: Booking[], skipSync = false) => {
    const prev = privateRead<Booking>(KEYS.BOOKINGS, SEED_BOOKINGS);
    privateWrite(KEYS.BOOKINGS, bookings);
    if (!skipSync && !autoSyncSuppressed) {
      const changed = findChangedItems(prev, bookings);
      syncToBackend('bookings', changed);
    }
  },
  refreshBookings: async (): Promise<Booking[]> => {
    await initialSyncPromise;
    return refreshPrivate('bookings', KEYS.BOOKINGS, SEED_BOOKINGS);
  },
  saveBookingsToBackend: (items: Booking[]): Promise<void> => postItemsToBackend('bookings', items),

  getNotifications: (): AppNotification[] =>
    readKey<AppNotification[]>(KEYS.NOTIFICATIONS, SEED_NOTIFICATIONS),
  setNotifications: (notifications: AppNotification[], skipSync = false) => {
    const prev = readKey<AppNotification[]>(KEYS.NOTIFICATIONS, SEED_NOTIFICATIONS);
    writeKey(KEYS.NOTIFICATIONS, notifications);
    if (!skipSync && !autoSyncSuppressed) {
      const changed = findChangedItems(prev, notifications);
      syncToBackend('notifications', changed);
    }
  },
  refreshNotifications: async (): Promise<AppNotification[]> => {
    await initialSyncPromise;
    return pullFromBackend('notifications', KEYS.NOTIFICATIONS, SEED_NOTIFICATIONS, false);
  },
  saveNotificationsToBackend: (items: AppNotification[]): Promise<void> =>
    postItemsToBackend('notifications', items),

  getSessionUserId: (): string | null => {
    try {
      return localStorage.getItem(KEYS.SESSION);
    } catch {
      return null;
    }
  },
  setSessionUserId: (userId: string | null) => {
    if (!userId) privateRows.clear();
    try {
      if (userId) localStorage.setItem(KEYS.SESSION, userId);
      else localStorage.removeItem(KEYS.SESSION);
    } catch {
      // Ignore storage quota errors
    }
  },

  clearMemoryCacheForTests: () => {
    memoryCache.clear();
  },
};
