import { useAuthStore } from '../../store/useAuthStore';
import { selectTracking } from '../../services/tracking';
import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  CreditCard,
  Lock,
  Star,
  XCircle,
} from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Modal } from '../../components/ui/Modal';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Textarea } from '../../components/ui/Textarea';
import { Timeline } from '../../components/ui/Timeline';
import { useAppStore } from '../../store/useAppStore';
import { formatCurrency, formatDate } from '../../utils/format';

export const RepairTrackingPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    bookings: rows,
    approveQuote,
    declineQuote,
    addCustomerPhotos,
    addToast,
  } = useAppStore();

  const [declineModalOpen, setDeclineModalOpen] = useState(false);
  const [declineReason, setDeclineReason] = useState('');

  const user = useAuthStore(state => state.user);
  const { bookings, selected } = selectTracking(rows, user?.id, id);

  if (id && !selected) {
    return (
      <AppShell title="Repair Tracking">
        <EmptyState title="Repair unavailable" description="Open your repair list to check your bookings."
          actionLabel="My Repairs" onAction={() => navigate('/tracking')} />
      </AppShell>
    );
  }

  if (!selected) {
    return (
      <AppShell title="Repair Tracking">
        <EmptyState
          title="No active requests or repairs"
          description="Submit a service request to receive a quote and track your repair."
          actionLabel="Book a Service"
          onAction={() => navigate('/book')}
        />
      </AppShell>
    );
  }

  const activeQuote = selected.lockedQuote || selected.quote;
  const isPaid = selected.payment?.status === 'paid';
  const canPay =
    Boolean(selected.lockedQuote) &&
    !isPaid &&
    selected.status !== 'Declined' &&
    selected.status !== 'Expired';
  const canPickupReview =
    Boolean(selected.qcResult?.passed) &&
    isPaid &&
    !selected.review &&
    selected.status === 'Ready for Pickup';

  const handleApprove = async () => {
    try {
      await approveQuote(selected.id);
      addToast('success', 'Quote approved! Price is now locked.');
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to approve quote.');
    }
  };

  const handleDecline = async () => {
    try {
      await declineQuote(selected.id, declineReason);
      setDeclineModalOpen(false);
      setDeclineReason('');
      addToast('info', 'Quote declined.');
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to decline quote.');
    }
  };

  const handleAddExtraPhoto = (itemId: string, files: FileList | null) => {
    if (!files || files.length === 0) return;
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          void addCustomerPhotos(selected.id, itemId, [reader.result])
            .then(() => addToast('success', 'Additional photo uploaded and sent to workshop.'))
            .catch((err) =>
              addToast('error', err instanceof Error ? err.message : 'Failed to upload photo.')
            );
        }
      };
      reader.readAsDataURL(file);
    });
  };

  return (
    <AppShell title="Repair Tracking" showBack={Boolean(id)}>
      <div className="space-y-4">
        {bookings.length > 1 && (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {bookings.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => navigate(`/tracking/${b.id}`)}
                className={`px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap border transition ${
                  b.id === selected.id
                    ? 'bg-primary text-white border-primary'
                    : 'bg-surface text-ink border-border hover:bg-background'
                }`}
              >
                {b.bookingCode} • {b.vehicle.model}
              </button>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column: Header + Timeline */}
          <div className="lg:col-span-6 space-y-4">
            <Card>
              <div className="flex items-start justify-between gap-2 pb-3 border-b border-border">
                <div>
                  <p className="text-xs font-bold text-secondary">
                    {selected.bookingCode}
                  </p>
                  <h1 className="text-xl font-extrabold text-primary">
                    {selected.vehicle.brand} {selected.vehicle.model}
                  </h1>
                  <p className="text-xs text-ink-muted">
                    {selected.serviceLabel} • {selected.vehicle.plateNumber}
                  </p>
                </div>
                <StatusBadge status={selected.status} />
              </div>

              {selected.status === 'Submitted' && (
                <div className="mt-4 p-3.5 rounded-xl bg-status-info-bg/50 text-xs text-primary">
                  <strong>Waiting for quote:</strong> Our workshop team is reviewing your damage photos and will send a final itemised quote shortly.
                </div>
              )}

              {selected.status === 'Expired' && (
                <div className="mt-4 p-3.5 rounded-xl bg-slate-100 text-xs text-ink space-y-2">
                  <p className="font-bold text-status-danger">Quote Expired</p>
                  <p className="text-ink-muted">
                    This quote expired after 3 days. Please submit a new request to receive an updated quote.
                  </p>
                  <Button size="sm" onClick={() => navigate('/book')}>
                    Re-submit Request
                  </Button>
                </div>
              )}

              {selected.additionalPhotosRequested && (
                <div className="mt-4 p-3.5 rounded-xl bg-status-warning-bg text-xs space-y-2">
                  <p className="font-bold text-status-warning flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4" />
                    Workshop Requested More Photos / Info
                  </p>
                  <p className="text-ink">{selected.additionalPhotosReason}</p>
                  {selected.damageItems[0] && (
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-primary text-white font-semibold cursor-pointer">
                      <Camera className="w-3.5 h-3.5" />
                      Upload Additional Photo
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handleAddExtraPhoto(selected.damageItems[0].id, e.target.files)
                        }
                      />
                    </label>
                  )}
                </div>
              )}

              <div className="pt-4">
                <Timeline steps={selected.timeline} />
              </div>
            </Card>
          </div>

          {/* Right Column: Quote Details, Damage Items & Actions */}
          <div className="lg:col-span-6 space-y-4">
            {activeQuote && (
              <Card className="space-y-3">
                <div className="flex items-center justify-between border-b border-border pb-2.5">
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-primary">
                      {selected.lockedQuote ? 'Approved & Locked Quote' : 'Final Workshop Quote'}
                    </h2>
                    {selected.lockedQuote && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-status-success-bg text-status-success text-[10px] font-bold">
                        <Lock className="w-3 h-3" /> Locked
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-ink-muted">
                    {activeQuote.estimatedDays} working day(s)
                  </span>
                </div>

                <div className="divide-y divide-border text-xs">
                  {activeQuote.items.map((item) => (
                    <div key={item.id} className="py-2 flex justify-between gap-3">
                      <div>
                        <p className="font-bold text-ink">{item.panelLabel}</p>
                        <p className="text-ink-muted">{item.label}</p>
                      </div>
                      <span className="font-bold text-primary whitespace-nowrap">
                        {formatCurrency(item.finalPrice)}
                      </span>
                    </div>
                  ))}
                  {activeQuote.addOns.map((addon) => (
                    <div key={addon.id} className="py-2 flex justify-between gap-3">
                      <span className="text-ink-muted">Add-on: {addon.label}</span>
                      <span className="font-semibold text-ink">
                        {formatCurrency(addon.price)}
                      </span>
                    </div>
                  ))}
                  {activeQuote.discountAmount > 0 && (
                    <div className="py-2 flex justify-between gap-3 text-status-success font-semibold">
                      <span>Multi-panel Discount ({activeQuote.discountPercent}%)</span>
                      <span>-{formatCurrency(activeQuote.discountAmount)}</span>
                    </div>
                  )}
                </div>

                <div className="p-3 rounded-xl bg-background flex items-center justify-between">
                  <div>
                    <p className="text-xs text-ink-muted">Total Quote</p>
                    <p className="text-xs text-ink-muted">
                      Est. Completion: <strong>{formatDate(activeQuote.estimatedCompletionDate)}</strong>
                    </p>
                  </div>
                  <p className="font-display text-2xl font-extrabold text-accent">
                    {formatCurrency(activeQuote.totalAmount)}
                  </p>
                </div>

                {activeQuote.adminNote && (
                  <p className="text-xs text-ink bg-background p-3 rounded-xl">
                    <strong>Workshop Note:</strong> {activeQuote.adminNote}
                  </p>
                )}

                {selected.status === 'Quoted' && (
                  <div className="space-y-2 pt-1">
                    <p className="text-[11px] text-ink-muted">
                      Quote valid until {formatDate(activeQuote.expiresAt)}. Approving locks this exact price.
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      <Button
                        variant="outline"
                        leftIcon={<XCircle className="w-4 h-4" />}
                        onClick={() => setDeclineModalOpen(true)}
                      >
                        Decline
                      </Button>
                      <Button
                        variant="primary"
                        leftIcon={<CheckCircle2 className="w-4 h-4" />}
                        onClick={handleApprove}
                      >
                        Approve Quote
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            )}

            {/* Damage Items Reference */}
            <Card className="space-y-2.5">
              <h3 className="text-base font-bold text-primary">
                Submitted Damage Items ({selected.damageItems.length})
              </h3>
              <div className="space-y-2">
                {selected.damageItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start gap-3 p-2.5 rounded-xl bg-background text-xs"
                  >
                    {item.photos[0] && (
                      <img
                        src={item.photos[0]}
                        alt={item.panelLabel}
                        className="w-14 h-14 rounded-lg object-cover shrink-0"
                      />
                    )}
                    <div>
                      <p className="font-bold text-primary">{item.panelLabel}</p>
                      <p className="text-ink-muted">
                        {item.damageTypeLabel} • {item.severity} • {item.size}
                      </p>
                      {item.description && (
                        <p className="text-ink mt-1">{item.description}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            {canPay && (
              <Button
                fullWidth
                size="lg"
                leftIcon={<CreditCard className="w-4 h-4" />}
                onClick={() => navigate(`/payment/${selected.id}`)}
              >
                Proceed to Payment ({formatCurrency(selected.lockedQuote!.totalAmount)})
              </Button>
            )}

            {canPickupReview && (
              <Button
                fullWidth
                size="lg"
                variant="secondary"
                leftIcon={<Star className="w-4 h-4" />}
                onClick={() => navigate(`/pickup/${selected.id}`)}
              >
                Pickup &amp; Leave a Review
              </Button>
            )}
          </div>
        </div>
      </div>

      <Modal
        isOpen={declineModalOpen}
        onClose={() => setDeclineModalOpen(false)}
        title="Decline Quote"
      >
        <div className="space-y-4">
          <Textarea
            label="Reason (Optional)"
            placeholder="Let us know why you are declining (English or Bahasa Indonesia)..."
            value={declineReason}
            onChange={(e) => setDeclineReason(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-3">
            <Button variant="outline" onClick={() => setDeclineModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDecline}>
              Confirm Decline
            </Button>
          </div>
        </div>
      </Modal>
    </AppShell>
  );
};
