import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, Lock, Upload, XCircle } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Select } from '../../components/ui/Select';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Textarea } from '../../components/ui/Textarea';
import { isTransitionAllowed } from '../../services/bookingService';
import { useAppStore } from '../../store/useAppStore';
import { useAuthStore } from '../../store/useAuthStore';
import { BookingStatus, REPAIR_FLOW_STAGES } from '../../types';
import { formatCurrency } from '../../utils/format';

export const AdminUpdatePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const { bookings, loadAllBookings, updateRepairProgress, submitInspection, addToast } =
    useAppStore();
  const fileRef = useRef<HTMLInputElement>(null);

  const booking = bookings.find((b) => b.id === id);

  useEffect(() => {
    if (!booking) {
      void loadAllBookings();
    }
  }, [booking, loadAllBookings]);

  // Default next allowed stage
  const getNextStage = (current: BookingStatus): BookingStatus => {
    if (current === 'Approved') return 'Received';
    const idx = REPAIR_FLOW_STAGES.indexOf(current);
    if (idx >= 0 && idx < REPAIR_FLOW_STAGES.length - 1) {
      return REPAIR_FLOW_STAGES[idx + 1];
    }
    return current;
  };

  const [stage, setStage] = useState<BookingStatus>(
    booking ? getNextStage(booking.status) : 'Received'
  );
  const [initializedBookingId, setInitializedBookingId] = useState<string | null>(
    booking?.id ?? null
  );

  useEffect(() => {
    if (booking && initializedBookingId !== booking.id) {
      setStage(getNextStage(booking.status));
      setInitializedBookingId(booking.id);
    }
  }, [booking, initializedBookingId]);
  const [note, setNote] = useState('');
  const [reason, setReason] = useState('');
  const [photoUrl, setPhotoUrl] = useState<string>('');
  const [error, setError] = useState('');

  // Inspection specific state
  const [inspectionPassed, setInspectionPassed] = useState(true);
  const [inspectionNotes, setInspectionNotes] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');

  if (!booking) {
    return (
      <AppShell title="Update Repair Progress" showBack>
        <EmptyState
          title="Order not found"
          description="Could not find this repair order."
          actionLabel="Back to Orders"
          onAction={() => navigate('/admin')}
        />
      </AppShell>
    );
  }

  const handleFile = (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setPhotoUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleInspectionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await submitInspection({
        bookingId: booking.id,
        passed: inspectionPassed,
        notes: inspectionNotes,
        checkedBy: user?.name || 'Workshop Admin',
        rejectionReason: inspectionPassed ? undefined : rejectionReason,
      });
      addToast(
        inspectionPassed ? 'success' : 'warning',
        inspectionPassed
          ? `${booking.bookingCode} passed inspection and moved to Body Repair.`
          : `${booking.bookingCode} inspection rejected.`
      );
      navigate('/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Inspection update failed.');
    }
  };

  const handleProgressSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const check = isTransitionAllowed(booking.status, stage, reason);
    if (!check.allowed) {
      setError(check.error || 'Invalid status transition.');
      return;
    }

    try {
      await updateRepairProgress({
        bookingId: booking.id,
        stage,
        note: note.trim() || undefined,
        photoUrl: photoUrl || undefined,
        reason: reason.trim() || undefined,
      });
      addToast(
        'success',
        `Updated ${booking.bookingCode} to "${stage}" & notified customer.`
      );
      navigate('/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status.');
    }
  };

  const fromIdx = REPAIR_FLOW_STAGES.indexOf(booking.status);
  const toIdx = REPAIR_FLOW_STAGES.indexOf(stage);
  const isGoingBackward = fromIdx > 0 && toIdx >= 0 && toIdx < fromIdx;

  // Quality Check is submitted via the dedicated QC page
  const stageOptions = REPAIR_FLOW_STAGES.filter((s) => s !== 'Ready for Pickup').map(
    (s) => ({ label: s, value: s })
  );

  return (
    <AppShell title="Update Repair Progress" showBack>
      <div className="max-w-2xl space-y-4">
        <Card className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-secondary">{booking.bookingCode}</p>
            <StatusBadge status={booking.status} />
          </div>
          <h1 className="text-xl font-extrabold text-primary">
            {booking.vehicle.brand} {booking.vehicle.model} ({booking.vehicle.plateNumber})
          </h1>
          <div className="flex items-center justify-between text-xs pt-2 border-t border-border">
            <span className="text-ink-muted">Customer: {booking.customerName}</span>
            {booking.lockedQuote && (
              <span className="inline-flex items-center gap-1 font-bold text-primary">
                <Lock className="w-3.5 h-3.5 text-status-success" />
                Locked Total: {formatCurrency(booking.lockedQuote.totalAmount)}
              </span>
            )}
          </div>
        </Card>

        {error && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-status-danger-bg text-status-danger text-xs font-medium"
          >
            {error}
          </div>
        )}

        {booking.status === 'Inspection' ? (
          <Card>
            <form onSubmit={handleInspectionSubmit} className="space-y-4">
              <div>
                <h2 className="text-lg font-bold text-primary">
                  Workshop Inspection Verification
                </h2>
                <p className="text-xs text-ink-muted">
                  Verify vehicle condition against submitted photos. Inspection cannot change the locked quote price.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setInspectionPassed(true)}
                  className={`p-3.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition ${
                    inspectionPassed
                      ? 'bg-status-success-bg border-status-success text-status-success'
                      : 'bg-surface border-border text-ink-muted'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Inspection Passed
                </button>
                <button
                  type="button"
                  onClick={() => setInspectionPassed(false)}
                  className={`p-3.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition ${
                    !inspectionPassed
                      ? 'bg-status-danger-bg border-status-danger text-status-danger'
                      : 'bg-surface border-border text-ink-muted'
                  }`}
                >
                  <XCircle className="w-4 h-4" />
                  Reject / Re-booking
                </button>
              </div>

              {!inspectionPassed && (
                <Textarea
                  label="Rejection Reason (Required)"
                  placeholder="Explain why inspection failed or why re-booking is needed..."
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                />
              )}

              <Textarea
                label="Inspection Notes"
                placeholder="Record physical inspection observations..."
                value={inspectionNotes}
                onChange={(e) => setInspectionNotes(e.target.value)}
              />

              <Button type="submit" fullWidth size="lg">
                Submit Inspection Result
              </Button>
            </form>
          </Card>
        ) : (
          <Card>
            <form onSubmit={handleProgressSubmit} className="space-y-4">
              <Select
                label="Target Repair Stage (Allowed Transitions Only)"
                value={stage}
                onChange={(e) => setStage(e.target.value as BookingStatus)}
                options={stageOptions}
              />

              {isGoingBackward && (
                <Textarea
                  label="Reason for Moving Back (Required)"
                  placeholder="Explain why this order is returning to an earlier stage..."
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              )}

              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">
                  Upload Progress Photo (Optional)
                </label>
                <div
                  onClick={() => fileRef.current?.click()}
                  className="border-2 border-dashed border-border rounded-2xl p-5 text-center cursor-pointer bg-background hover:border-secondary transition"
                >
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleFile(e.target.files)}
                  />
                  {photoUrl ? (
                    <img
                      src={photoUrl}
                      alt="Progress preview"
                      className="w-full max-h-44 object-cover rounded-xl"
                    />
                  ) : (
                    <div className="space-y-1">
                      <Upload className="w-6 h-6 text-secondary mx-auto" />
                      <p className="text-xs font-semibold text-primary">
                        Drag or choose file
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <Textarea
                label="Technician Note"
                placeholder="e.g. Base coat applied, curing in oven booth..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />

              <Button type="submit" fullWidth size="lg">
                Update Status
              </Button>
            </form>
          </Card>
        )}
      </div>
    </AppShell>
  );
};
