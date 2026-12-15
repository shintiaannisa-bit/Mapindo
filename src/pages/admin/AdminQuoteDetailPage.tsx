import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Camera, Lock, Plus, Trash2, ZoomIn } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Textarea } from '../../components/ui/Textarea';
import {
  ADD_ONS,
  calculateIndicativeRange,
  getMultiPanelDiscountPercent,
  MODIFICATION_GUIDE,
  PanelId,
} from '../../config/priceGuide';
import { useAppStore } from '../../store/useAppStore';
import { QuoteAddOn, QuoteLineItem } from '../../types';
import { formatCurrency } from '../../utils/format';

export const AdminQuoteDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { bookings, loadAllBookings, sendQuote, requestMorePhotos, addToast } = useAppStore();

  const booking = bookings.find((b) => b.id === id);

  useEffect(() => {
    if (!booking) {
      void loadAllBookings();
    }
  }, [booking, loadAllBookings]);

  const initialItems: QuoteLineItem[] = useMemo(() => {
    if (!booking) return [];
    if (booking.quote?.items) return booking.quote.items;
    return booking.damageItems.map((di) => {
      let midpoint = Math.round(
        (di.indicativeRange.min + di.indicativeRange.max) / 2
      );
      let suggestedDays = 2;
      try {
        const calc = calculateIndicativeRange({
          panelId: di.panelId as PanelId,
          damageTypeId: di.damageTypeId,
          severity: di.severity,
          size: di.size,
          bodyClass: booking.vehicle.bodyClass,
          paintType: booking.vehicle.paintType,
        });
        midpoint = calc.midpoint;
        suggestedDays = calc.suggestedDays;
      } catch {
        // Fallback to saved range midpoint
      }
      return {
        id: `qli-${di.id}`,
        damageItemId: di.id,
        label: `${di.damageTypeLabel} (${di.severity}, ${di.size})`,
        panelLabel: di.panelLabel,
        guideMin: di.indicativeRange.min,
        guideMax: di.indicativeRange.max,
        finalPrice: midpoint,
        durationDays: suggestedDays,
        outsideGuideReason: '',
      };
    });
  }, [booking]);

  const [items, setItems] = useState<QuoteLineItem[]>(initialItems);
  const [addOns, setAddOns] = useState<QuoteAddOn[]>(booking?.quote?.addOns || []);
  const [discountPercent, setDiscountPercent] = useState<number>(
    booking?.quote?.discountPercent ??
      getMultiPanelDiscountPercent(booking?.damageItems.length ?? 0)
  );
  const [adminNote, setAdminNote] = useState(booking?.quote?.adminNote || '');
  const [error, setError] = useState('');
  const [initializedBookingId, setInitializedBookingId] = useState<string | null>(
    booking?.id ?? null
  );

  useEffect(() => {
    if (booking && initializedBookingId !== booking.id) {
      setItems(initialItems);
      setAddOns(booking.quote?.addOns || []);
      setDiscountPercent(
        booking.quote?.discountPercent ??
          getMultiPanelDiscountPercent(booking.damageItems.length)
      );
      setAdminNote(booking.quote?.adminNote || '');
      setInitializedBookingId(booking.id);
    }
  }, [booking, initialItems, initializedBookingId]);

  const [zoomPhoto, setZoomPhoto] = useState<string | null>(null);
  const [infoModalOpen, setInfoModalOpen] = useState(false);
  const [infoReason, setInfoReason] = useState('');

  if (!booking) {
    return (
      <AppShell title="Quote Detail" showBack>
        <EmptyState
          title="Booking not found"
          description="Could not find this booking."
          actionLabel="Back to Quotes"
          onAction={() => navigate('/admin/quotes')}
        />
      </AppShell>
    );
  }

  const isLocked = Boolean(booking.lockedQuote) || booking.status === 'Approved';
  const isEditable = !isLocked && (booking.status === 'Submitted' || booking.status === 'Quoted');

  const itemsTotal = items.reduce((s, i) => s + (Number(i.finalPrice) || 0), 0);
  const addOnsTotal = addOns.reduce((s, a) => s + (Number(a.price) || 0), 0);
  const subtotal = itemsTotal + addOnsTotal;
  const discountAmount = Math.round((subtotal * discountPercent) / 100);
  const grandTotal = Math.max(0, subtotal - discountAmount);

  const toggleAddOn = (addon: { id: string; label: string; price: number }) => {
    if (!isEditable) return;
    setAddOns((prev) =>
      prev.some((a) => a.id === addon.id)
        ? prev.filter((a) => a.id !== addon.id)
        : [...prev, addon]
    );
  };

  const addCustomLineItem = (label = 'Custom Workshop Item', price = 500000) => {
    setItems((prev) => [
      ...prev,
      {
        id: `qli-custom-${Date.now()}`,
        label,
        panelLabel: 'Additional / Modification',
        guideMin: 0,
        guideMax: 0,
        finalPrice: price,
        durationDays: 2,
      },
    ]);
  };

  const handleSendQuote = async () => {
    setError('');
    try {
      await sendQuote({
        bookingId: booking.id,
        items,
        addOns,
        discountPercent,
        adminNote,
      });
      addToast('success', `Final quote sent to ${booking.customerName}!`);
      navigate('/admin/quotes');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send quote.');
    }
  };

  const handleRequestInfo = async () => {
    try {
      await requestMorePhotos(booking.id, infoReason);
      setInfoModalOpen(false);
      addToast('info', 'Requested additional photos/info from customer.');
      navigate('/admin/quotes');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send request.');
    }
  };

  return (
    <AppShell title={`Quote ${booking.bookingCode}`} showBack>
      <div className="space-y-4">
        {isLocked && (
          <div className="p-3.5 rounded-xl bg-status-success-bg text-status-success text-xs font-bold flex items-center gap-2">
            <Lock className="w-4 h-4 shrink-0" />
            Price is LOCKED because the customer approved this quote. No price or duration edits are permitted.
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Customer Vehicle, Damage Items & Zoomable Photos */}
          <div className="lg:col-span-5 space-y-4">
            <Card className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-secondary">
                  {booking.bookingCode}
                </span>
                <StatusBadge status={booking.status} />
              </div>
              <h1 className="text-xl font-extrabold text-primary">
                {booking.vehicle.brand} {booking.vehicle.model} ({booking.vehicle.year})
              </h1>
              <p className="text-xs text-ink-muted">
                {booking.customerName} • {booking.vehicle.plateNumber} •{' '}
                {booking.vehicle.bodyClass} • {booking.vehicle.paintType}
              </p>
              <p className="text-xs text-ink">
                Service: <strong>{booking.serviceLabel}</strong>
              </p>
            </Card>

            <Card className="space-y-3">
              <h2 className="text-base font-bold text-primary">
                Customer Damage Items ({booking.damageItems.length})
              </h2>
              {booking.damageItems.map((di) => (
                <div
                  key={di.id}
                  className="p-3 rounded-xl bg-background border border-border space-y-2 text-xs"
                >
                  <div className="flex justify-between">
                    <span className="font-bold text-primary">{di.panelLabel}</span>
                    <span className="text-secondary font-semibold">
                      Guide: {formatCurrency(di.indicativeRange.min)} –{' '}
                      {formatCurrency(di.indicativeRange.max)}
                    </span>
                  </div>
                  <p className="text-ink-muted">
                    {di.damageTypeLabel} • {di.severity} • {di.size}
                  </p>
                  {di.description && (
                    <p className="text-ink bg-surface p-2 rounded-lg border border-border">
                      {di.description}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {di.photos.map((photo, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setZoomPhoto(photo)}
                        className="relative group rounded-lg overflow-hidden border border-border"
                      >
                        <img
                          src={photo}
                          alt={`${di.panelLabel} ${idx + 1}`}
                          className="w-20 h-16 object-cover"
                        />
                        <span className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition">
                          <ZoomIn className="w-4 h-4" />
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}

              {isEditable && (
                <Button
                  size="sm"
                  variant="outline"
                  fullWidth
                  leftIcon={<Camera className="w-3.5 h-3.5" />}
                  onClick={() => setInfoModalOpen(true)}
                >
                  Request More Photos / Info
                </Button>
              )}
            </Card>
          </div>

          {/* Right: Quote Builder */}
          <div className="lg:col-span-7 space-y-4">
            <Card className="space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-2.5">
                <h2 className="text-lg font-bold text-primary">
                  Final Quote Line Items
                </h2>
                {isEditable && (
                  <Button
                    size="sm"
                    variant="outline"
                    leftIcon={<Plus className="w-3.5 h-3.5" />}
                    onClick={() => addCustomLineItem()}
                  >
                    Add Item
                  </Button>
                )}
              </div>

              {error && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-status-danger-bg text-status-danger text-xs font-medium"
                >
                  {error}
                </div>
              )}

              <div className="space-y-3">
                {items.map((item, idx) => {
                  const outsideGuide =
                    item.guideMax > 0 &&
                    (item.finalPrice < item.guideMin ||
                      item.finalPrice > item.guideMax);

                  return (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-xl bg-background border border-border space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1">
                          <Input
                            value={item.panelLabel}
                            disabled={!isEditable}
                            onChange={(e) => {
                              const next = [...items];
                              next[idx] = { ...item, panelLabel: e.target.value };
                              setItems(next);
                            }}
                          />
                          <p className="text-[11px] text-ink-muted mt-1">
                            {item.label}
                            {item.guideMax > 0 && (
                              <>
                                {' '}
                                • Guide: {formatCurrency(item.guideMin)} –{' '}
                                {formatCurrency(item.guideMax)}
                              </>
                            )}
                          </p>
                        </div>
                        {isEditable && items.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setItems((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="p-2 text-status-danger hover:bg-status-danger-bg rounded-lg"
                            aria-label="Remove line item"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <Input
                          label="Final Price (IDR)"
                          type="number"
                          step={10000}
                          disabled={!isEditable}
                          value={item.finalPrice}
                          onChange={(e) => {
                            const next = [...items];
                            next[idx] = {
                              ...item,
                              finalPrice: Number(e.target.value) || 0,
                            };
                            setItems(next);
                          }}
                        />
                        <Input
                          label="Duration (Working Days)"
                          type="number"
                          min={1}
                          max={30}
                          disabled={!isEditable}
                          value={item.durationDays}
                          onChange={(e) => {
                            const next = [...items];
                            next[idx] = {
                              ...item,
                              durationDays: Math.max(1, Number(e.target.value) || 1),
                            };
                            setItems(next);
                          }}
                        />
                      </div>

                      {outsideGuide && (
                        <Input
                          label="Reason for price outside guide range (Required)"
                          placeholder="e.g. Hidden bracket replacement needed"
                          disabled={!isEditable}
                          value={item.outsideGuideReason || ''}
                          onChange={(e) => {
                            const next = [...items];
                            next[idx] = {
                              ...item,
                              outsideGuideReason: e.target.value,
                            };
                            setItems(next);
                          }}
                        />
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Modification Guide Quick Add */}
              {isEditable && booking.serviceLabel.includes('Modification') && (
                <div>
                  <p className="text-xs font-bold text-primary mb-1.5">
                    Modification Guide Quick-Add
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {MODIFICATION_GUIDE.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => addCustomLineItem(m.label, m.price)}
                        className="px-2.5 py-1 rounded-lg bg-background border border-border text-[11px] font-semibold hover:border-accent"
                      >
                        + {m.label} ({formatCurrency(m.price)})
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Add-ons */}
              <div>
                <p className="text-xs font-bold text-primary mb-2">
                  Optional Add-ons
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {ADD_ONS.map((addon) => {
                    const checked = addOns.some((a) => a.id === addon.id);
                    return (
                      <label
                        key={addon.id}
                        className={`flex items-center justify-between p-2.5 rounded-xl border text-xs cursor-pointer ${
                          checked
                            ? 'border-accent bg-accent-soft/30'
                            : 'border-border bg-surface'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            disabled={!isEditable}
                            checked={checked}
                            onChange={() => toggleAddOn(addon)}
                            className="text-accent rounded"
                          />
                          <span className="font-semibold">{addon.label}</span>
                        </div>
                        <span className="font-bold text-primary">
                          {formatCurrency(addon.price)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Discount & Note */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-start">
                <Input
                  label="Multi-Panel Discount (%)"
                  type="number"
                  min={0}
                  max={25}
                  disabled={!isEditable}
                  value={discountPercent}
                  onChange={(e) =>
                    setDiscountPercent(Math.min(25, Math.max(0, Number(e.target.value) || 0)))
                  }
                />
                <div className="md:col-span-2">
                  <Textarea
                    label="Admin Note to Customer"
                    placeholder="Explain repair scope, paint matching, or drop-off instructions..."
                    disabled={!isEditable}
                    value={adminNote}
                    onChange={(e) => setAdminNote(e.target.value)}
                  />
                </div>
              </div>

              {/* Summary */}
              <div className="p-4 rounded-xl bg-navy-gradient text-white flex items-center justify-between">
                <div className="text-xs space-y-0.5">
                  <p className="text-white/75">Subtotal: {formatCurrency(subtotal)}</p>
                  {discountAmount > 0 && (
                    <p className="text-accent-soft">
                      Discount ({discountPercent}%): -{formatCurrency(discountAmount)}
                    </p>
                  )}
                </div>
                <div className="text-right">
                  <p className="text-[11px] uppercase tracking-wider text-white/75">
                    Final Quote Total
                  </p>
                  <p className="font-display text-2xl font-extrabold">
                    {formatCurrency(grandTotal)}
                  </p>
                </div>
              </div>

              {isEditable && (
                <Button fullWidth size="lg" onClick={handleSendQuote}>
                  Send Quote to Customer
                </Button>
              )}
            </Card>
          </div>
        </div>
      </div>

      {/* Photo Zoom Modal */}
      <Modal
        isOpen={Boolean(zoomPhoto)}
        onClose={() => setZoomPhoto(null)}
        title="Damage Photo"
        maxWidthClass="md:max-w-2xl"
      >
        {zoomPhoto && (
          <img
            src={zoomPhoto}
            alt="Zoomed damage"
            className="w-full max-h-[70vh] object-contain rounded-xl"
          />
        )}
      </Modal>

      {/* Request More Photos Modal */}
      <Modal
        isOpen={infoModalOpen}
        onClose={() => setInfoModalOpen(false)}
        title="Request More Photos / Info"
      >
        <div className="space-y-4">
          <Textarea
            label="What additional photos or information do you need?"
            placeholder="e.g. Please upload a closer photo of the bumper bracket."
            value={infoReason}
            onChange={(e) => setInfoReason(e.target.value)}
          />
          <Button fullWidth onClick={handleRequestInfo}>
            Send Request to Customer
          </Button>
        </div>
      </Modal>
    </AppShell>
  );
};
