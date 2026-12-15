import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AppShell } from '../../components/layout/AppShell';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { reportService } from '../../services/reportService';
import { useAppStore } from '../../store/useAppStore';
import { formatCurrency, formatDate } from '../../utils/format';

export const AdminReportsPage: React.FC = () => {
  const { bookings, loadAllBookings } = useAppStore();
  const [tab, setTab] = useState<'transactions' | 'bookings' | 'customers'>(
    'transactions'
  );
  const [startDate, setStartDate] = useState('2025-11-01');
  const [endDate, setEndDate] = useState('2026-12-31');

  useEffect(() => {
    void loadAllBookings();
  }, [loadAllBookings]);

  const filtered = useMemo(
    () => reportService.getFilteredBookings(startDate, endDate),
    [startDate, endDate, bookings]
  );

  const summary = useMemo(() => reportService.getSummary(filtered), [filtered]);
  const chartData = useMemo(() => reportService.getChartData(filtered), [filtered]);

  const paidOrders = filtered.filter((b) => b.payment?.status === 'paid');

  const customers = useMemo(() => {
    const map = new Map<string, { name: string; count: number; total: number }>();
    filtered.forEach((b) => {
      const existing = map.get(b.customerName) || {
        name: b.customerName,
        count: 0,
        total: 0,
      };
      existing.count += 1;
      existing.total += b.payment?.amount ?? b.lockedQuote?.totalAmount ?? 0;
      map.set(b.customerName, existing);
    });
    return Array.from(map.values());
  }, [filtered]);

  return (
    <AppShell title="Workshop Reports">
      <div className="space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl lg:text-3xl font-extrabold text-primary">
              Workshop Reports
            </h1>
            <p className="text-xs md:text-sm text-ink-muted">
              Revenue and transaction metrics computed directly from approved &amp; paid bookings.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2.5 md:w-80">
            <Input
              label="From"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
            <Input
              label="To"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
        </div>

        {/* Side-by-side KPI Stat Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <Card className="bg-navy-gradient text-white border-0 col-span-2 lg:col-span-1">
            <p className="text-[11px] text-white/75 uppercase tracking-wider font-semibold">
              Total Revenue (Paid)
            </p>
            <p className="font-display text-2xl lg:text-3xl font-extrabold mt-1">
              {formatCurrency(summary.totalRevenue)}
            </p>
          </Card>
          <Card>
            <p className="text-[11px] text-ink-muted uppercase tracking-wider font-semibold">
              Paid Transactions
            </p>
            <p className="font-display text-2xl lg:text-3xl font-extrabold text-primary mt-1">
              {summary.totalTransactions}
            </p>
          </Card>
          <Card>
            <p className="text-[11px] text-ink-muted uppercase tracking-wider font-semibold">
              Approved Quotes
            </p>
            <p className="font-display text-2xl lg:text-3xl font-extrabold text-secondary mt-1">
              {summary.approvedCount}
            </p>
          </Card>
          <Card>
            <p className="text-[11px] text-ink-muted uppercase tracking-wider font-semibold">
              Completed Orders
            </p>
            <p className="font-display text-2xl lg:text-3xl font-extrabold text-accent mt-1">
              {summary.completedCount}
            </p>
          </Card>
        </div>

        {/* Bar Chart */}
        <Card>
          <h2 className="text-base lg:text-lg font-bold text-primary mb-3">
            Paid Revenue by Date
          </h2>
          <div className="h-56 lg:h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis
                  tick={{ fontSize: 10, fill: '#64748B' }}
                  tickFormatter={(v) => `${(v / 1000000).toFixed(1)}M`}
                />
                <Tooltip
                  formatter={(value: number) => formatCurrency(value)}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="revenue" fill="#2E6FA7" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Tabs */}
        <div className="grid grid-cols-3 bg-surface p-1 rounded-xl border border-border max-w-md">
          {(['transactions', 'bookings', 'customers'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`min-h-[38px] rounded-lg text-xs font-bold capitalize transition ${
                tab === t
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-ink-muted hover:text-primary'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Tab Details */}
        <Card className="space-y-2.5">
          <h3 className="text-base font-bold text-primary capitalize">
            {tab} List
          </h3>

          {tab === 'transactions' && (
            <div className="divide-y divide-border">
              {paidOrders.map((b) => (
                <div
                  key={b.id}
                  className="py-3 flex items-center justify-between text-xs"
                >
                  <div>
                    <p className="font-bold text-primary">{b.bookingCode}</p>
                    <p className="text-ink-muted">
                      {b.customerName} • {b.payment?.provider || 'Paid'} •{' '}
                      {b.payment?.paidAt ? formatDate(b.payment.paidAt) : ''}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-ink">
                      {formatCurrency(b.payment?.amount ?? 0)}
                    </p>
                    <StatusBadge status="Paid" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'bookings' && (
            <div className="divide-y divide-border">
              {filtered.map((b) => (
                <div
                  key={b.id}
                  className="py-3 flex items-center justify-between text-xs"
                >
                  <div>
                    <p className="font-bold text-primary">
                      {b.bookingCode} • {b.vehicle.brand} {b.vehicle.model}
                    </p>
                    <p className="text-ink-muted">
                      {formatDate(b.scheduledDate)} • {b.serviceLabel}
                    </p>
                  </div>
                  <StatusBadge status={b.status} />
                </div>
              ))}
            </div>
          )}

          {tab === 'customers' && (
            <div className="divide-y divide-border">
              {customers.map((c) => (
                <div
                  key={c.name}
                  className="py-3 flex items-center justify-between text-xs"
                >
                  <div>
                    <p className="font-bold text-primary">{c.name}</p>
                    <p className="text-ink-muted">{c.count} booking(s)</p>
                  </div>
                  <p className="font-bold text-ink">{formatCurrency(c.total)}</p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </AppShell>
  );
};
