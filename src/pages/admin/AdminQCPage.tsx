import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Textarea } from '../../components/ui/Textarea';
import { useAppStore } from '../../store/useAppStore';
import { useAuthStore } from '../../store/useAuthStore';

export const AdminQCPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const { bookings, loadAllBookings, submitQC, addToast } = useAppStore();

  const booking = bookings.find((b) => b.id === id);

  useEffect(() => {
    if (!booking) {
      void loadAllBookings();
    }
  }, [booking, loadAllBookings]);

  const [bodyCondition, setBodyCondition] = useState(
    booking?.qcResult?.bodyCondition ?? true
  );
  const [paintingResult, setPaintingResult] = useState(
    booking?.qcResult?.paintingResult ?? true
  );
  const [finalInspection, setFinalInspection] = useState(
    booking?.qcResult?.finalInspection ?? true
  );
  const [notes, setNotes] = useState(booking?.qcResult?.notes ?? '');
  const [error, setError] = useState('');
  const [initializedBookingId, setInitializedBookingId] = useState<string | null>(
    booking?.id ?? null
  );

  useEffect(() => {
    if (booking && initializedBookingId !== booking.id) {
      setBodyCondition(booking.qcResult?.bodyCondition ?? true);
      setPaintingResult(booking.qcResult?.paintingResult ?? true);
      setFinalInspection(booking.qcResult?.finalInspection ?? true);
      setNotes(booking.qcResult?.notes ?? '');
      setInitializedBookingId(booking.id);
    }
  }, [booking, initializedBookingId]);

  if (!booking) {
    return (
      <AppShell title="Quality Check (QC)" showBack>
        <EmptyState
          title="Order not found"
          description="Could not find this repair order."
          actionLabel="Back to Orders"
          onAction={() => navigate('/admin')}
        />
      </AppShell>
    );
  }

  if (booking.status !== 'Quality Check') {
    return (
      <AppShell title="Quality Check (QC)" showBack>
        <EmptyState
          title="Not ready for Quality Check"
          description={`Quality Check can only be submitted when the order is at the "Quality Check" stage. Current stage: "${booking.status}".`}
          actionLabel="Back to Orders"
          onAction={() => navigate('/admin')}
        />
      </AppShell>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const passed = bodyCondition && paintingResult && finalInspection;
    try {
      await submitQC({
        bookingId: booking.id,
        qc: {
          bodyCondition,
          paintingResult,
          finalInspection,
          notes: notes.trim() || 'All quality standards verified.',
          passed,
          checkedBy: user?.name || 'Workshop Admin',
        },
      });
      addToast(
        passed ? 'success' : 'warning',
        passed
          ? `QC passed! ${booking.bookingCode} is now Ready for Pickup.`
          : 'QC saved with pending items.'
      );
      navigate('/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit QC.');
    }
  };

  return (
    <AppShell title="Quality Check (QC)" showBack>
      <div className="max-w-2xl space-y-4">
        <Card>
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-secondary">{booking.bookingCode}</p>
            <StatusBadge status={booking.status} />
          </div>
          <h1 className="text-xl font-extrabold text-primary mt-1">
            {booking.vehicle.brand} {booking.vehicle.model}
          </h1>
          <p className="text-xs text-ink-muted">{booking.serviceLabel}</p>
        </Card>

        {error && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-status-danger-bg text-status-danger text-xs font-medium"
          >
            {error}
          </div>
        )}

        <Card>
          <form onSubmit={handleSubmit} className="space-y-4">
            <h2 className="text-lg font-bold text-primary">QC Checklist</h2>

            <label className="flex items-center justify-between p-3.5 rounded-xl bg-background cursor-pointer">
              <div>
                <p className="text-sm font-bold text-ink">Body condition</p>
                <p className="text-xs text-ink-muted">
                  Panels aligned, dents removed cleanly
                </p>
              </div>
              <input
                type="checkbox"
                checked={bodyCondition}
                onChange={(e) => setBodyCondition(e.target.checked)}
                className="w-5 h-5 text-accent rounded focus:ring-accent"
              />
            </label>

            <label className="flex items-center justify-between p-3.5 rounded-xl bg-background cursor-pointer">
              <div>
                <p className="text-sm font-bold text-ink">Painting result</p>
                <p className="text-xs text-ink-muted">
                  Color match accurate, gloss &amp; clear coat smooth
                </p>
              </div>
              <input
                type="checkbox"
                checked={paintingResult}
                onChange={(e) => setPaintingResult(e.target.checked)}
                className="w-5 h-5 text-accent rounded focus:ring-accent"
              />
            </label>

            <label className="flex items-center justify-between p-3.5 rounded-xl bg-background cursor-pointer">
              <div>
                <p className="text-sm font-bold text-ink">Final inspection</p>
                <p className="text-xs text-ink-muted">
                  Interior/exterior clean, trims &amp; lights checked
                </p>
              </div>
              <input
                type="checkbox"
                checked={finalInspection}
                onChange={(e) => setFinalInspection(e.target.checked)}
                className="w-5 h-5 text-accent rounded focus:ring-accent"
              />
            </label>

            <Textarea
              label="Note"
              placeholder="Add inspection notes..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />

            <Button type="submit" fullWidth size="lg">
              Submit QC
            </Button>
          </form>
        </Card>
      </div>
    </AppShell>
  );
};
