import type { Booking } from '../types';

export function selectTracking(rows: Booking[], userId?: string, id?: string) {
  const bookings = userId ? rows.filter(row => row.userId === userId) : [];
  const selected = id !== undefined
    ? bookings.find(row => row.id === id)
    : bookings.find(row => row.status !== 'Completed') ?? bookings[0];
  return { bookings, selected };
}
