import { Booking } from '../types';
import { formatDate } from '../utils/format';
import { storage } from './storage';

export interface ChartPoint {
  label: string;
  revenue: number;
  transactions: number;
}

export const reportService = {
  getFilteredBookings(startDate?: string, endDate?: string): Booking[] {
    const all = storage.getBookings();
    return all.filter((b) => {
      const created = b.createdAt.slice(0, 10);
      if (startDate && created < startDate) return false;
      if (endDate && created > endDate) return false;
      return true;
    });
  },

  getSummary(bookings: Booking[]) {
    const approvedBookings = bookings.filter((b) => Boolean(b.lockedQuote));
    const paidBookings = bookings.filter((b) => b.payment?.status === 'paid');
    const totalRevenue = paidBookings.reduce(
      (sum, b) => sum + (b.payment?.amount ?? b.lockedQuote?.totalAmount ?? 0),
      0
    );
    const completedCount = bookings.filter((b) => b.status === 'Completed').length;

    return {
      totalRevenue,
      totalTransactions: paidBookings.length,
      approvedCount: approvedBookings.length,
      totalBookings: bookings.length,
      completedCount,
    };
  },

  getChartData(bookings: Booking[]): ChartPoint[] {
    const paidBookings = bookings.filter((b) => b.payment?.status === 'paid');
    const byDate = new Map<string, ChartPoint>();

    paidBookings
      .slice()
      .sort((a, b) =>
        (a.payment?.paidAt || a.createdAt).localeCompare(
          b.payment?.paidAt || b.createdAt
        )
      )
      .forEach((b) => {
        const key = formatDate(b.payment?.paidAt || b.createdAt);
        const existing = byDate.get(key) || {
          label: key,
          revenue: 0,
          transactions: 0,
        };
        existing.revenue += b.payment?.amount ?? b.lockedQuote?.totalAmount ?? 0;
        existing.transactions += 1;
        byDate.set(key, existing);
      });

    return Array.from(byDate.values());
  },
};
