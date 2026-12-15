import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpDown, FileSpreadsheet, Search } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Input } from '../../components/ui/Input';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useAppStore } from '../../store/useAppStore';
import { BookingStatus } from '../../types';
import { formatCurrency, formatDate } from '../../utils/format';

const QUOTE_STATUSES: Array<'All' | BookingStatus> = [
  'All',
  'Submitted',
  'Quoted',
  'Approved',
  'Declined',
  'Expired',
];

export const AdminQuotesPage: React.FC = () => {
  const { bookings, loadAllBookings } = useAppStore();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'All' | BookingStatus>('All');
  const [sortDesc, setSortDesc] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    void loadAllBookings();
    const onFocus = () => {
      void loadAllBookings();
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [loadAllBookings]);

  const quoteBookings = useMemo(() => {
    const q = search.toLowerCase();
    return bookings
      .filter((b) =>
        ['Submitted', 'Quoted', 'Approved', 'Declined', 'Expired'].includes(b.status)
      )
      .filter((b) => filter === 'All' || b.status === filter)
      .filter(
        (b) =>
          !q ||
          b.bookingCode.toLowerCase().includes(q) ||
          b.customerName.toLowerCase().includes(q) ||
          b.vehicle.model.toLowerCase().includes(q)
      )
      .sort((a, b) =>
        sortDesc
          ? b.createdAt.localeCompare(a.createdAt)
          : a.createdAt.localeCompare(b.createdAt)
      );
  }, [bookings, search, filter, sortDesc]);

  return (
    <AppShell title="Quote Management">
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl lg:text-3xl font-extrabold text-primary">
              Quote Management
            </h1>
            <p className="text-xs md:text-sm text-ink-muted">
              Review submitted damage reports, set final itemised prices, and send quotes.
            </p>
          </div>
          <Button
            size="sm"
            variant="outline"
            leftIcon={<ArrowUpDown className="w-3.5 h-3.5" />}
            onClick={() => setSortDesc((s) => !s)}
          >
            Date: {sortDesc ? 'Newest First' : 'Oldest First'}
          </Button>
        </div>

        <div className="flex flex-col md:flex-row gap-3">
          <div className="flex-1">
            <Input
              placeholder="Search booking code, customer, or vehicle..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              leftIcon={<Search className="w-4 h-4" />}
            />
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1 items-center">
            {QUOTE_STATUSES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setFilter(s)}
                className={`px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap border transition ${
                  filter === s
                    ? 'bg-primary text-white border-primary'
                    : 'bg-surface text-ink-muted border-border hover:text-primary'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {quoteBookings.length === 0 ? (
          <EmptyState
            title="No quote requests found"
            description="No submitted or quoted bookings match your filter."
          />
        ) : (
          <>
            {/* Phone / Tablet stacked cards */}
            <div className="space-y-3 lg:hidden">
              {quoteBookings.map((b) => (
                <Card key={b.id} className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-secondary">
                        {b.bookingCode} • {formatDate(b.createdAt)}
                      </p>
                      <h2 className="text-base font-bold text-primary">
                        {b.customerName}
                      </h2>
                      <p className="text-xs text-ink-muted">
                        {b.vehicle.brand} {b.vehicle.model} • {b.damageItems.length} item(s)
                      </p>
                    </div>
                    <StatusBadge status={b.status} />
                  </div>
                  <Button
                    size="sm"
                    fullWidth
                    variant={b.status === 'Submitted' ? 'primary' : 'outline'}
                    leftIcon={<FileSpreadsheet className="w-3.5 h-3.5" />}
                    onClick={() => navigate(`/admin/quotes/${b.id}`)}
                  >
                    {b.status === 'Submitted' ? 'Review & Send Quote' : 'View Quote'}
                  </Button>
                </Card>
              ))}
            </div>

            {/* Laptop Data Table */}
            <Card padding="none" className="hidden lg:block overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-background border-b border-border text-ink-muted uppercase">
                    <tr>
                      <th className="py-3.5 px-4 font-bold">Booking</th>
                      <th className="py-3.5 px-4 font-bold">Customer</th>
                      <th className="py-3.5 px-4 font-bold">Vehicle</th>
                      <th className="py-3.5 px-4 font-bold">Items</th>
                      <th className="py-3.5 px-4 font-bold">Quote Total</th>
                      <th className="py-3.5 px-4 font-bold">Status</th>
                      <th className="py-3.5 px-4 font-bold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {quoteBookings.map((b) => (
                      <tr key={b.id} className="hover:bg-background/60 transition">
                        <td className="py-3.5 px-4">
                          <p className="font-bold text-secondary">{b.bookingCode}</p>
                          <p className="text-[11px] text-ink-muted">
                            {formatDate(b.createdAt)}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-ink">
                          {b.customerName}
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-semibold text-primary">
                            {b.vehicle.brand} {b.vehicle.model}
                          </p>
                          <p className="text-[11px] text-ink-muted">
                            {b.vehicle.bodyClass} • {b.vehicle.paintType}
                          </p>
                        </td>
                        <td className="py-3.5 px-4">{b.damageItems.length}</td>
                        <td className="py-3.5 px-4 font-bold text-primary">
                          {b.lockedQuote
                            ? formatCurrency(b.lockedQuote.totalAmount)
                            : b.quote
                            ? formatCurrency(b.quote.totalAmount)
                            : '—'}
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusBadge status={b.status} />
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <Button
                            size="sm"
                            variant={b.status === 'Submitted' ? 'primary' : 'outline'}
                            onClick={() => navigate(`/admin/quotes/${b.id}`)}
                          >
                            {b.status === 'Submitted' ? 'Create Quote' : 'View'}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </>
        )}
      </div>
    </AppShell>
  );
};
