import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClipboardCheck, Search, Wrench } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Input } from '../../components/ui/Input';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useAppStore } from '../../store/useAppStore';
import { BookingStatus } from '../../types';
import { formatCurrency, formatDate } from '../../utils/format';

const FILTERS: Array<'All' | BookingStatus> = [
  'All',
  'Approved',
  'Received',
  'Inspection',
  'Body Repair',
  'Painting',
  'Quality Check',
  'Ready for Pickup',
  'Completed',
];

export const AdminOrdersPage: React.FC = () => {
  const { bookings, loadAllBookings } = useAppStore();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | BookingStatus>('All');
  const navigate = useNavigate();

  useEffect(() => {
    void loadAllBookings();
    const onFocus = () => {
      void loadAllBookings();
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [loadAllBookings]);

  const activeBookings = bookings.filter((b) =>
    [
      'Approved',
      'Received',
      'Inspection',
      'Body Repair',
      'Painting',
      'Quality Check',
      'Ready for Pickup',
      'Completed',
    ].includes(b.status)
  );

  const filtered = activeBookings.filter((b) => {
    const matchesStatus = statusFilter === 'All' || b.status === statusFilter;
    const q = search.toLowerCase();
    const matchesQuery =
      !q ||
      b.bookingCode.toLowerCase().includes(q) ||
      b.customerName.toLowerCase().includes(q) ||
      b.vehicle.brand.toLowerCase().includes(q) ||
      b.vehicle.model.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  return (
    <AppShell title="Repair Management">
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-extrabold text-primary">
            Repair Management
          </h1>
          <p className="text-xs md:text-sm text-ink-muted">
            Manage approved workshop orders, run inspections, update stages, and submit QC.
          </p>
        </div>

        <Input
          placeholder="Search code, customer, or vehicle..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          leftIcon={<Search className="w-4 h-4" />}
        />

        <div className="flex gap-2 overflow-x-auto pb-1">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setStatusFilter(f)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition ${
                statusFilter === f
                  ? 'bg-primary text-white border-primary'
                  : 'bg-surface text-ink-muted border-border hover:text-primary'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="No matching repair orders"
            description="Try adjusting your search query or status filter."
          />
        ) : (
          <>
            {/* Mobile / Tablet Stacked Cards */}
            <div className="space-y-3 lg:hidden">
              {filtered.map((b) => (
                <Card key={b.id} className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-secondary">
                        {b.bookingCode} • {formatDate(b.scheduledDate)}
                      </p>
                      <h2 className="text-base font-bold text-primary mt-0.5">
                        {b.vehicle.brand} {b.vehicle.model} ({b.vehicle.plateNumber})
                      </h2>
                      <p className="text-xs text-ink-muted">
                        {b.customerName} •{' '}
                        {b.lockedQuote ? formatCurrency(b.lockedQuote.totalAmount) : '—'}
                      </p>
                    </div>
                    <StatusBadge status={b.status} />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <Button
                      size="sm"
                      variant="secondary"
                      leftIcon={<Wrench className="w-3.5 h-3.5" />}
                      onClick={() => navigate(`/admin/orders/${b.id}/update`)}
                    >
                      {b.status === 'Inspection' ? 'Inspection' : 'Update Stage'}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={b.status !== 'Quality Check'}
                      leftIcon={<ClipboardCheck className="w-3.5 h-3.5" />}
                      onClick={() => navigate(`/admin/orders/${b.id}/qc`)}
                    >
                      Quality Check
                    </Button>
                  </div>
                </Card>
              ))}
            </div>

            {/* Laptop Data Table */}
            <Card padding="none" className="hidden lg:block overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-background border-b border-border text-ink-muted uppercase">
                    <tr>
                      <th className="py-3.5 px-4 font-bold">Order</th>
                      <th className="py-3.5 px-4 font-bold">Customer</th>
                      <th className="py-3.5 px-4 font-bold">Vehicle</th>
                      <th className="py-3.5 px-4 font-bold">Locked Total</th>
                      <th className="py-3.5 px-4 font-bold">Stage / Status</th>
                      <th className="py-3.5 px-4 font-bold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filtered.map((b) => (
                      <tr key={b.id} className="hover:bg-background/60 transition">
                        <td className="py-3.5 px-4">
                          <p className="font-bold text-secondary">{b.bookingCode}</p>
                          <p className="text-[11px] text-ink-muted">
                            {formatDate(b.scheduledDate)}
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
                            {b.vehicle.plateNumber}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 font-bold text-primary">
                          {b.lockedQuote
                            ? formatCurrency(b.lockedQuote.totalAmount)
                            : '—'}
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusBadge status={b.status} />
                        </td>
                        <td className="py-3.5 px-4 text-right space-x-2">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => navigate(`/admin/orders/${b.id}/update`)}
                          >
                            {b.status === 'Inspection' ? 'Inspection' : 'Update Stage'}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={b.status !== 'Quality Check'}
                            onClick={() => navigate(`/admin/orders/${b.id}/qc`)}
                          >
                            QC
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
