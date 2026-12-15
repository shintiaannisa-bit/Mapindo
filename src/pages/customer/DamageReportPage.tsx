import React, { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, Plus, Trash2 } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Select } from '../../components/ui/Select';
import { Textarea } from '../../components/ui/Textarea';
import {
  calculateIndicativeRange,
  getCompatibleDamageTypes,
  PANELS,
  PanelId,
  SEVERITY_HELPER,
} from '../../config/priceGuide';
import { bookingService } from '../../services/bookingService';
import { useAppStore } from '../../store/useAppStore';
import { useAuthStore } from '../../store/useAuthStore';
import { useBookingDraftStore } from '../../store/useBookingDraftStore';
import { DamageItem, DamageSeverity, DamageSize } from '../../types';
import { formatCurrency } from '../../utils/format';

const SEVERITIES: DamageSeverity[] = ['Minor', 'Moderate', 'Severe'];
const SIZES: DamageSize[] = [
  'Under 5 cm',
  '5-15 cm',
  '15-30 cm',
  'Over 30 cm',
  'Entire panel',
];

export const DamageReportPage: React.FC = () => {
  const draft = useBookingDraftStore();
  const user = useAuthStore((s) => s.user);
  const { createBooking, addToast } = useAppStore();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [panelId, setPanelId] = useState<PanelId>('front_bumper');
  const compatibleTypes = useMemo(() => getCompatibleDamageTypes(panelId), [panelId]);
  const [damageTypeId, setDamageTypeId] = useState<string>(
    compatibleTypes[0]?.id || 'bumper_scuff'
  );
  const [severity, setSeverity] = useState<DamageSeverity>('Moderate');
  const [size, setSize] = useState<DamageSize>('5-15 cm');
  const [photos, setPhotos] = useState<string[]>([]);
  const [description, setDescription] = useState('');
  const [itemError, setItemError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handlePanelChange = (nextPanel: PanelId) => {
    setPanelId(nextPanel);
    const nextTypes = getCompatibleDamageTypes(nextPanel);
    if (!nextTypes.some((t) => t.id === damageTypeId)) {
      setDamageTypeId(nextTypes[0]?.id || '');
    }
  };

  const liveRange = useMemo(() => {
    try {
      return calculateIndicativeRange({
        panelId,
        damageTypeId,
        severity,
        size,
        bodyClass: draft.bodyClass,
        paintType: draft.paintType,
      });
    } catch {
      return null;
    }
  }, [panelId, damageTypeId, severity, size, draft.bodyClass, draft.paintType]);

  const readImageAsDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Failed to read image file.'));
      reader.onload = () => {
        if (typeof reader.result !== 'string') {
          reject(new Error('Invalid image data.'));
          return;
        }
        const rawDataUrl = reader.result;
        if (file.size <= 250 * 1024 || typeof document === 'undefined') {
          resolve(rawDataUrl);
          return;
        }
        const img = new Image();
        img.onerror = () => resolve(rawDataUrl);
        img.onload = () => {
          const maxDim = 1280;
          const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
          const width = Math.max(1, Math.round(img.width * scale));
          const height = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(rawDataUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL('image/jpeg', 0.78);
          resolve(compressed.length < rawDataUrl.length ? compressed : rawDataUrl);
        };
        img.src = rawDataUrl;
      };
      reader.readAsDataURL(file);
    });

  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    Array.from(files).forEach((file) => {
      if (!file.type.startsWith('image/')) return;
      void readImageAsDataUrl(file).then((dataUrl) => {
        setPhotos((prev) => [...prev, dataUrl]);
        setItemError('');
      }).catch(() => undefined);
    });
  };

  const handleAddItem = () => {
    if (photos.length === 0) {
      setItemError('Please upload at least 1 photo for this damage item.');
      return;
    }
    if (!liveRange) {
      setItemError('Selected panel and damage type are incompatible.');
      return;
    }

    const panel = PANELS.find((p) => p.id === panelId)!;
    const dt = compatibleTypes.find((t) => t.id === damageTypeId)!;

    const newItem: DamageItem = {
      id: `di-${Date.now()}-${Math.floor(Math.random() * 100)}`,
      panelId,
      panelLabel: panel.label,
      damageTypeId,
      damageTypeLabel: dt.label,
      severity,
      size,
      photos,
      description: description.trim() || undefined,
      indicativeRange: { min: liveRange.min, max: liveRange.max },
    };

    draft.addDamageItem(newItem);
    setPhotos([]);
    setDescription('');
    setItemError('');
    setSubmitError('');
    addToast('success', `Added ${panel.label} — ${dt.label}`);
  };

  const totalRange = useMemo(() => {
    return draft.damageItems.reduce(
      (acc, i) => ({
        min: acc.min + i.indicativeRange.min,
        max: acc.max + i.indicativeRange.max,
      }),
      { min: 0, max: 0 }
    );
  }, [draft.damageItems]);

  const handleSubmitRequest = async () => {
    if (!user || isSubmitting) return;
    if (draft.damageItems.length === 0) {
      setSubmitError('Please add at least one damage item to your request.');
      return;
    }
    if (!draft.accuracyConfirmed) {
      setSubmitError('Please check the accuracy confirmation box before submitting.');
      return;
    }

    const services = bookingService
      .getServices()
      .filter((s) => draft.serviceIds.includes(s.id));
    const serviceLabel =
      services.map((s) => s.name).join(' + ') || 'Body Repair';

    setSubmitError('');
    setIsSubmitting(true);
    try {
      const created = await createBooking({
        userId: user.id,
        customerName: user.name,
        vehicle: {
          brand: draft.vehicleBrand || 'Honda',
          model: draft.vehicleModel || 'Civic RS',
          year: draft.vehicleYear || 2023,
          plateNumber: draft.plateNumber || 'B 1428 KJL',
          bodyClass: draft.bodyClass,
          paintType: draft.paintType,
        },
        serviceIds: draft.serviceIds,
        serviceLabel,
        scheduledDate: draft.scheduledDate,
        scheduledTime: draft.scheduledTime,
        damageItems: draft.damageItems,
        accuracyConfirmed: draft.accuracyConfirmed,
      });

      draft.resetDraft();
      addToast('success', 'Request submitted! Waiting for workshop quote.');
      navigate(`/book/confirmation/${created.id}`);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Failed to submit order. Please try again.';
      setSubmitError(msg);
      addToast('error', msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AppShell title="Damage Report" showBack>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Add Damage Item Form */}
        <div className="lg:col-span-7 space-y-4">
          <Card className="space-y-4">
            <div>
              <h1 className="text-xl font-extrabold text-primary">
                Add Damage Item
              </h1>
              <p className="text-xs text-ink-muted">
                Add each damaged panel separately with at least 1 photo.
              </p>
            </div>

            {itemError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-status-danger-bg text-status-danger text-xs font-medium"
              >
                {itemError}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Select
                label="Panel"
                value={panelId}
                onChange={(e) => handlePanelChange(e.target.value as PanelId)}
                options={PANELS.map((p) => ({ label: p.label, value: p.id }))}
              />
              <Select
                label="Damage Type (Compatible)"
                value={damageTypeId}
                onChange={(e) => setDamageTypeId(e.target.value)}
                options={compatibleTypes.map((d) => ({
                  label: d.label,
                  value: d.id,
                }))}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <Select
                  label="Severity"
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value as DamageSeverity)}
                  options={SEVERITIES.map((s) => ({ label: s, value: s }))}
                />
                <p className="mt-1 text-[11px] text-ink-muted">
                  <strong>{severity}:</strong> {SEVERITY_HELPER[severity]}
                </p>
              </div>
              <Select
                label="Damage Size"
                value={size}
                onChange={(e) => setSize(e.target.value as DamageSize)}
                options={SIZES.map((s) => ({ label: s, value: s }))}
              />
            </div>

            {/* Indicative Range */}
            {liveRange && (
              <div className="p-3.5 rounded-xl bg-background border border-border">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-ink-muted">
                    Estimated Range (Guide)
                  </span>
                  <span className="text-sm font-extrabold text-primary">
                    {formatCurrency(liveRange.min)} – {formatCurrency(liveRange.max)}
                  </span>
                </div>
                <p className="text-[11px] text-ink-muted mt-1">
                  Indicative range only. Final quote will be confirmed by our team after reviewing your photos.
                </p>
              </div>
            )}

            {/* Photo Upload */}
            <div>
              <label className="block text-xs font-semibold text-ink mb-1.5">
                Damage Photos (At least 1 required)
              </label>
              <div
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
                }}
                className="border-2 border-dashed border-border rounded-2xl p-5 text-center cursor-pointer bg-background hover:border-secondary transition"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => handleFiles(e.target.files)}
                />
                <Camera className="w-6 h-6 text-secondary mx-auto mb-1" />
                <p className="text-xs font-bold text-primary">
                  Tap to upload photos
                </p>
              </div>

              {photos.length > 0 && (
                <div className="grid grid-cols-3 gap-2 mt-2.5">
                  {photos.map((src, idx) => (
                    <div
                      key={idx}
                      className="relative rounded-xl overflow-hidden border border-border"
                    >
                      <img
                        src={src}
                        alt={`Item preview ${idx + 1}`}
                        className="w-full h-20 object-cover"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setPhotos((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label="Remove photo"
                        className="absolute top-1 right-1 w-6 h-6 rounded-full bg-primary-dark/80 text-white flex items-center justify-center"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <Textarea
                label="Description (Optional)"
                placeholder="Describe the damage..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
              <p className="mt-1 text-[11px] text-ink-muted">
                You can write in English or Bahasa Indonesia.
              </p>
            </div>

            <Button
              variant="secondary"
              fullWidth
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={handleAddItem}
            >
              Add Damage Item to Request
            </Button>
          </Card>
        </div>

        {/* Right: Request Summary & Submit */}
        <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-24">
          <Card className="space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-2.5">
              <h2 className="text-lg font-bold text-primary">
                Request Summary ({draft.damageItems.length})
              </h2>
              <span className="text-xs text-ink-muted">
                {draft.vehicleBrand} {draft.vehicleModel}
              </span>
            </div>

            {draft.damageItems.length === 0 ? (
              <p className="text-xs text-ink-muted py-4 text-center">
                No damage items added yet. Use the form to add one or more damaged panels.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                {draft.damageItems.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-xl bg-background border border-border flex items-start gap-2.5"
                  >
                    <img
                      src={item.photos[0]}
                      alt={item.panelLabel}
                      className="w-12 h-12 rounded-lg object-cover shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-primary truncate">
                        {item.panelLabel}
                      </p>
                      <p className="text-[11px] text-ink-muted">
                        {item.damageTypeLabel} • {item.severity} • {item.size}
                      </p>
                      <p className="text-xs font-bold text-secondary mt-1">
                        {formatCurrency(item.indicativeRange.min)} –{' '}
                        {formatCurrency(item.indicativeRange.max)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => draft.removeDamageItem(item.id)}
                      className="text-status-danger p-1 hover:bg-status-danger-bg rounded-lg"
                      aria-label="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {draft.damageItems.length > 0 && (
              <div className="p-3 rounded-xl bg-accent-soft/40 border border-accent/20 text-xs">
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-ink">
                    Indicative Total Range
                  </span>
                  <span className="font-extrabold text-primary text-sm">
                    {formatCurrency(totalRange.min)} – {formatCurrency(totalRange.max)}
                  </span>
                </div>
                <p className="text-[11px] text-ink-muted mt-1">
                  Indicative range only. Final quote will be confirmed by our team after reviewing your photos.
                </p>
              </div>
            )}

            <label className="flex items-start gap-2.5 text-xs text-ink cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={draft.accuracyConfirmed}
                onChange={(e) => draft.setAccuracyConfirmed(e.target.checked)}
                className="w-4 h-4 mt-0.5 rounded border-border text-accent focus:ring-accent"
              />
              <span>I confirm the photos show all damaged areas.</span>
            </label>

            {submitError && (
              <p className="text-xs text-status-danger font-medium">{submitError}</p>
            )}

            <Button fullWidth size="lg" isLoading={isSubmitting} onClick={handleSubmitRequest}>
              Submit Request
            </Button>
          </Card>
        </div>
      </div>
    </AppShell>
  );
};
