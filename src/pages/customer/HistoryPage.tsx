import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Car, Star } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useAppStore } from '../../store/useAppStore';
import { formatCurrency, formatDate } from '../../utils/format';

export const HistoryPage: React.FC = () => {
  const bookings = useAppStore((s) => s.bookings);
  const navigate = useNavigate();

  const completed = bookings.filter((b) => b.status === 'Completed');

  return (
    <AppShell title="Service History">
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-extrabold text-primary">
            Service History
          </h1>
          <p className="text-xs md:text-sm text-ink-muted">
            Your past completed repairs, locked receipts, and reviews.
          </p>
        </div>

        {completed.length === 0 ? (
          <EmptyState
            title="No completed services yet"
            description="Once your vehicle repair is completed and picked up, it will appear here."
            actionLabel="Book a Service"
            onAction={() => navigate('/book')}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {completed.map((b) => (
              <Card key={b.id} className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-primary">
                      {b.serviceLabel}
                    </h2>
                    <p className="text-xs text-ink-muted flex items-center gap-1 mt-0.5">
                      <Calendar className="w-3.5 h-3.5" />
                      {formatDate(b.scheduledDate)} • {b.bookingCode}
                    </p>
                  </div>
                  <StatusBadge status="Completed" />
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-border text-xs">
                  <span className="inline-flex items-center gap-1.5 text-ink-muted">
                    <Car className="w-3.5 h-3.5 text-secondary" />
                    {b.vehicle.brand} {b.vehicle.model}
                  </span>
                  <span className="font-extrabold text-primary text-sm">
                    {formatCurrency(
                      b.payment?.amount ?? b.lockedQuote?.totalAmount ?? 0
                    )}
                  </span>
                </div>

                {b.review && (
                  <div className="p-2.5 rounded-xl bg-background text-xs flex items-start gap-2">
                    <div className="inline-flex items-center gap-0.5 text-amber-500 font-bold shrink-0">
                      <Star className="w-3.5 h-3.5 fill-amber-400" />
                      {b.review.rating}
                    </div>
                    <p className="text-ink-muted italic">
                      &ldquo;{b.review.comment}&rdquo;
                    </p>
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
};
