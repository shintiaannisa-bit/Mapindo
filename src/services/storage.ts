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

const API_URL = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_URL || 'http://localhost/mapindo-api/api.php';

const KEYS = {
  USERS: 'mapindo_users_v2',
  VEHICLES: 'mapindo_vehicles_v2',
  SERVICES: 'mapindo_services_v2',
  BOOKINGS: 'mapindo_bookings_v2',
  NOTIFICATIONS: 'mapindo_notifications_v2',
  SESSION: 'mapindo_session_v2',
  SESSION_TOKEN: 'mapindo_session_token_v2',
} as const;

function readKey<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeKey<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value));
}

// Kirim perubahan data secara otomatis ke PHP + MySQL
function syncToBackend<T>(resource: 'users' | 'vehicles' | 'bookings' | 'notifications', items: T[]): void {
  if (typeof fetch === 'undefined') return;
  fetch(`${API_URL}?resource=${resource}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items }),
  }).catch((err) => {
    console.warn(`[MySQL Sync] Gagal menyimpan ${resource}:`, err);
  });
}

// Tarik data terbaru dari MySQL saat aplikasi dimuat di browser
async function pullFromBackend<T>(
  resource: 'users' | 'vehicles' | 'bookings' | 'notifications',
  storageKey: string,
  seedFallback: T[]
): Promise<void> {
  if (typeof fetch === 'undefined') return;
  try {
    const res = await fetch(`${API_URL}?resource=${resource}`);
    if (!res.ok) return;
    const remoteData = (await res.json()) as T[];
    if (Array.isArray(remoteData) && remoteData.length > 0) {
      writeKey(storageKey, remoteData);
    } else if (Array.isArray(remoteData) && remoteData.length === 0) {
      // Jika tabel MySQL masih kosong saat pertama kali, isi otomatis dengan data awal (seed)
      const currentLocal = readKey<T[]>(storageKey, seedFallback);
      if (currentLocal.length > 0) {
        syncToBackend(resource, currentLocal);
      }
    }
  } catch (err) {
    console.warn(`[MySQL Sync] Menggunakan cache lokal untuk ${resource}:`, err);
  }
}

// Jalankan sinkronisasi awal saat halaman web dibuka (kecuali saat unit test)
if (typeof window !== 'undefined' && !navigator.userAgent.includes('Node.js')) {
  Promise.all([
    pullFromBackend('users', KEYS.USERS, SEED_USERS),
    pullFromBackend('vehicles', KEYS.VEHICLES, SEED_VEHICLES),
    pullFromBackend('bookings', KEYS.BOOKINGS, SEED_BOOKINGS),
    pullFromBackend('notifications', KEYS.NOTIFICATIONS, SEED_NOTIFICATIONS),
  ]);
}

export const storage = {
  getUsers: (): User[] => readKey<User[]>(KEYS.USERS, SEED_USERS),
  setUsers: (users: User[]) => {
    writeKey(KEYS.USERS, users);
    syncToBackend('users', users);
  },

  getVehicles: (): Vehicle[] => readKey<Vehicle[]>(KEYS.VEHICLES, SEED_VEHICLES),
  setVehicles: (vehicles: Vehicle[]) => {
    writeKey(KEYS.VEHICLES, vehicles);
    syncToBackend('vehicles', vehicles);
  },

  getServices: (): Service[] => readKey<Service[]>(KEYS.SERVICES, SEED_SERVICES),

  getBookings: (): Booking[] => readKey<Booking[]>(KEYS.BOOKINGS, SEED_BOOKINGS),
  setBookings: (bookings: Booking[]) => {
    writeKey(KEYS.BOOKINGS, bookings);
    syncToBackend('bookings', bookings);
  },

  getNotifications: (): AppNotification[] =>
    readKey<AppNotification[]>(KEYS.NOTIFICATIONS, SEED_NOTIFICATIONS),
  setNotifications: (notifications: AppNotification[]) => {
    writeKey(KEYS.NOTIFICATIONS, notifications);
    syncToBackend('notifications', notifications);
  },

  getSessionUserId: (): string | null => localStorage.getItem(KEYS.SESSION),
  setSessionUserId: (userId: string | null) => {
    if (userId) localStorage.setItem(KEYS.SESSION, userId);
    else localStorage.removeItem(KEYS.SESSION);
  },

  getSessionToken: (): string | null => localStorage.getItem(KEYS.SESSION_TOKEN),
  setSessionToken: (token: string | null) => {
    if (token) localStorage.setItem(KEYS.SESSION_TOKEN, token);
    else localStorage.removeItem(KEYS.SESSION_TOKEN);
  },
};