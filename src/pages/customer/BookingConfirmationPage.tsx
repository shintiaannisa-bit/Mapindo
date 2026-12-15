import React, { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, Clock } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { bookingService } from '../../services/bookingService';
import { useAppStore } from '../../store/useAppStore';
import { useAuthStore } from '../../store/useAuthStore';
import { formatDate } from '../../utils/format';

export const BookingConfirmationPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const { bookings, loadUserData } = useAppStore();
  const booking = bookings.find((b) => b.id === id) || (id ? bookingService.getById(id) : undefined);

  useEffect(() => {
    if (!booking && user) {
      void loadUserData(user.id);
    }
  }, [booking, user, loadUserData]);

  return (
    <AppShell title="Request Submitted">
      <div className="max-w-lg mx-auto space-y-4 pt-2">
        <Card className="text-center py-7 px-5">
          <div className="w-16 h-16 rounded-full bg-status-info-bg text-status-info flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <h1 className="text-2xl font-extrabold text-primary">
            Request Submitted!
          </h1>
          <p className="text-xs text-ink-muted mt-1">
            Our workshop team is reviewing your photos to prepare your final quote.
          </p>

          <div className="mt-5 p-3.5 rounded-xl bg-background border border-border w-full">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Booking Code
            </p>
            <p className="font-display text-2xl font-extrabold text-accent tracking-wider mt-0.5">
              {booking?.bookingCode || '#MPD20251202-001'}
            </p>
            <div className="mt-2 flex items-center justify-center gap-2">
              <Clock className="w-3.5 h-3.5 text-status-info" />
              <span className="text-xs font-semibold text-primary">
                Waiting for quote
              </span>
              {booking && <StatusBadge status={booking.status} />}
            </div>
          </div>

          {booking && (
            <div className="mt-5 pt-4 border-t border-border text-left space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-ink-muted">Vehicle</span>
                <span className="font-bold text-ink">
                  {booking.vehicle.brand} {booking.vehicle.model} (
                  {booking.vehicle.plateNumber})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-muted">Service</span>
                <span className="font-bold text-ink">{booking.serviceLabel}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-muted">Damage Items</span>
                <span className="font-bold text-ink">
                  {booking.damageItems.length} item(s)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-muted">Preferred Drop-Off</span>
                <span className="font-bold text-ink">
                  {formatDate(booking.scheduledDate)} • {booking.scheduledTime}
                </span>
              </div>
            </div>
          )}
        </Card>

        <Button
          fullWidth
          size="lg"
          onClick={() => navigate(booking ? `/tracking/${booking.id}` : '/tracking')}
        >
          Track Request &amp; Quote
        </Button>
        <Button fullWidth variant="outline" onClick={() => navigate('/')}>
          Back to Home
        </Button>
      </div>
    </AppShell>
  );
};
