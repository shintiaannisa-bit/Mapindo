import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Car, Check, Clock, Wrench } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Stepper } from '../../components/ui/Stepper';
import { bookingService } from '../../services/bookingService';
import { useAppStore } from '../../store/useAppStore';
import { useBookingDraftStore } from '../../store/useBookingDraftStore';
import { PaintType, VehicleBodyClass } from '../../types';
import { formatCurrency, formatDate } from '../../utils/format';

const CAR_BRANDS = [
  'Honda',
  'Toyota',
  'Mitsubishi',
  'Mazda',
  'Suzuki',
  'Daihatsu',
  'Hyundai',
  'BMW',
  'Mercedes-Benz',
];

const BODY_CLASSES: VehicleBodyClass[] = [
  'Small/City',
  'Hatchback',
  'Sedan',
  'SUV/MPV',
  'Luxury/Premium',
];

const PAINT_TYPES: PaintType[] = ['Solid', 'Metallic', 'Pearl/Tri-coat'];
const TIME_SLOTS = ['08:00', '10:00', '13:00', '15:00', '17:00'];

export const BookServicePage: React.FC = () => {
  const [step, setStep] = useState(0);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const vehicles = useAppStore((s) => s.vehicles);
  const draft = useBookingDraftStore();
  const services = bookingService.getServices();

  const handleSelectSavedVehicle = (vehicleId: string) => {
    const found = vehicles.find((v) => v.id === vehicleId);
    if (found) {
      draft.setVehicle({
        brand: found.brand,
        model: found.model,
        year: found.year,
        plateNumber: found.plateNumber,
        bodyClass: found.bodyClass,
        paintType: found.paintType,
      });
      setError('');
    }
  };

  const toggleService = (id: string) => {
    const exists = draft.serviceIds.includes(id);
    if (exists && draft.serviceIds.length === 1) return;
    draft.setServiceIds(
      exists
        ? draft.serviceIds.filter((s) => s !== id)
        : [...draft.serviceIds, id]
    );
  };

  const handleNext = () => {
    setError('');
    if (step === 0) {
      if (!draft.vehicleBrand.trim() || !draft.vehicleModel.trim() || !draft.plateNumber.trim()) {
        setError('Please select a saved vehicle or enter brand, model, and plate number.');
        return;
      }
      setStep(1);
    } else if (step === 1) {
      if (draft.serviceIds.length === 0) {
        setError('Please select at least one service.');
        return;
      }
      setStep(2);
    } else {
      if (!draft.scheduledDate || !draft.scheduledTime) {
        setError('Please select a preferred date and time.');
        return;
      }
      navigate('/book/damage-report');
    }
  };

  const selectedServices = services.filter((s) => draft.serviceIds.includes(s.id));

  return (
    <AppShell title="Book a Service" showBack>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-4">
          <Stepper steps={['Vehicle', 'Service', 'Schedule']} currentStep={step} />

          {error && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-status-danger-bg text-status-danger text-xs font-medium"
            >
              {error}
            </div>
          )}

          {step === 0 && (
            <Card className="space-y-4">
              <div className="flex items-center gap-2">
                <Car className="w-5 h-5 text-accent" />
                <h2 className="text-lg font-bold text-primary">
                  Vehicle Information
                </h2>
              </div>

              {vehicles.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-ink-muted mb-2">
                    Quick Select Saved Vehicle
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {vehicles.map((v) => {
                      const selected =
                        draft.plateNumber === v.plateNumber &&
                        draft.vehicleModel === v.model;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => handleSelectSavedVehicle(v.id)}
                          className={`text-left p-3 rounded-xl border transition flex items-center justify-between ${
                            selected
                              ? 'border-accent bg-accent-soft/50'
                              : 'border-border hover:bg-background'
                          }`}
                        >
                          <div>
                            <p className="text-sm font-bold text-primary">
                              {v.brand} {v.model} ({v.year})
                            </p>
                            <p className="text-xs text-ink-muted">
                              {v.plateNumber} • {v.bodyClass} • {v.paintType}
                            </p>
                          </div>
                          {selected && <Check className="w-4 h-4 text-accent" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-border space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <Select
                    label="Car Brand"
                    placeholder="Select brand"
                    value={draft.vehicleBrand}
                    onChange={(e) =>
                      draft.setVehicle({
                        brand: e.target.value,
                        model: draft.vehicleModel,
                        year: draft.vehicleYear,
                        plateNumber: draft.plateNumber,
                        bodyClass: draft.bodyClass,
                        paintType: draft.paintType,
                      })
                    }
                    options={CAR_BRANDS.map((b) => ({ label: b, value: b }))}
                  />
                  <Input
                    label="Car Model"
                    placeholder="e.g. Civic RS, Avanza, Xpander"
                    value={draft.vehicleModel}
                    onChange={(e) =>
                      draft.setVehicle({
                        brand: draft.vehicleBrand,
                        model: e.target.value,
                        year: draft.vehicleYear,
                        plateNumber: draft.plateNumber,
                        bodyClass: draft.bodyClass,
                        paintType: draft.paintType,
                      })
                    }
                  />
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <Input
                    label="Year"
                    type="number"
                    min={1990}
                    max={2027}
                    value={draft.vehicleYear}
                    onChange={(e) =>
                      draft.setVehicle({
                        brand: draft.vehicleBrand,
                        model: draft.vehicleModel,
                        year: Number(e.target.value) || 2023,
                        plateNumber: draft.plateNumber,
                        bodyClass: draft.bodyClass,
                        paintType: draft.paintType,
                      })
                    }
                  />
                  <Input
                    label="Plate Number"
                    placeholder="B 1234 XYZ"
                    value={draft.plateNumber}
                    onChange={(e) =>
                      draft.setVehicle({
                        brand: draft.vehicleBrand,
                        model: draft.vehicleModel,
                        year: draft.vehicleYear,
                        plateNumber: e.target.value.toUpperCase(),
                        bodyClass: draft.bodyClass,
                        paintType: draft.paintType,
                      })
                    }
                  />
                  <Select
                    label="Body Class"
                    value={draft.bodyClass}
                    onChange={(e) =>
                      draft.setVehicle({
                        brand: draft.vehicleBrand,
                        model: draft.vehicleModel,
                        year: draft.vehicleYear,
                        plateNumber: draft.plateNumber,
                        bodyClass: e.target.value as VehicleBodyClass,
                        paintType: draft.paintType,
                      })
                    }
                    options={BODY_CLASSES.map((c) => ({ label: c, value: c }))}
                  />
                  <Select
                    label="Paint Type"
                    value={draft.paintType}
                    onChange={(e) =>
                      draft.setVehicle({
                        brand: draft.vehicleBrand,
                        model: draft.vehicleModel,
                        year: draft.vehicleYear,
                        plateNumber: draft.plateNumber,
                        bodyClass: draft.bodyClass,
                        paintType: e.target.value as PaintType,
                      })
                    }
                    options={PAINT_TYPES.map((p) => ({ label: p, value: p }))}
                  />
                </div>
              </div>
            </Card>
          )}

          {step === 1 && (
            <Card className="space-y-3">
              <div className="flex items-center gap-2">
                <Wrench className="w-5 h-5 text-accent" />
                <h2 className="text-lg font-bold text-primary">
                  Select Service Type
                </h2>
              </div>
              <p className="text-xs text-ink-muted">
                You can select one or combine multiple services (e.g. Body Repair + Car Painting).
              </p>
              <div className="space-y-2.5">
                {services.map((srv) => {
                  const selected = draft.serviceIds.includes(srv.id);
                  return (
                    <button
                      key={srv.id}
                      type="button"
                      onClick={() => toggleService(srv.id)}
                      className={`w-full text-left p-3.5 rounded-xl border transition flex items-start justify-between gap-3 ${
                        selected
                          ? 'border-accent bg-accent-soft/40'
                          : 'border-border hover:bg-background'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-bold text-primary">{srv.name}</p>
                        <p className="text-xs text-ink-muted mt-0.5">
                          {srv.shortDescription}
                        </p>
                        <p className="text-xs font-bold text-secondary mt-1.5">
                          Guide from {formatCurrency(srv.basePrice)} • {srv.estimatedDays}
                        </p>
                      </div>
                      <div
                        className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 ${
                          selected
                            ? 'bg-accent border-accent text-white'
                            : 'border-border'
                        }`}
                      >
                        {selected && <Check className="w-3.5 h-3.5" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </Card>
          )}

          {step === 2 && (
            <Card className="space-y-4">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-accent" />
                <h2 className="text-lg font-bold text-primary">
                  Preferred Drop-Off Schedule
                </h2>
              </div>

              <Input
                label="Preferred Date"
                type="date"
                min={new Date().toISOString().slice(0, 10)}
                value={draft.scheduledDate}
                onChange={(e) =>
                  draft.setSchedule(e.target.value, draft.scheduledTime)
                }
              />

              <div>
                <label className="block text-xs font-semibold text-ink mb-2">
                  Preferred Time (24h)
                </label>
                <div className="grid grid-cols-3 md:grid-cols-5 gap-2">
                  {TIME_SLOTS.map((slot) => {
                    const active = draft.scheduledTime === slot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => draft.setSchedule(draft.scheduledDate, slot)}
                        className={`min-h-[44px] rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition ${
                          active
                            ? 'bg-primary border-primary text-white'
                            : 'bg-surface border-border text-ink hover:bg-background'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5" />
                        {slot}
                      </button>
                    );
                  })}
                </div>
              </div>
            </Card>
          )}

          <div className="flex gap-3">
            {step > 0 && (
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => {
                  setError('');
                  setStep((s) => s - 1);
                }}
              >
                Back
              </Button>
            )}
            <Button className="flex-1" size="lg" onClick={handleNext}>
              {step === 2 ? 'Continue to Damage Report' : 'Next'}
            </Button>
          </div>
        </div>

        {/* Live Request Summary Panel (visible on Laptop >=1024px) */}
        <aside className="hidden lg:block lg:col-span-4 sticky top-24">
          <Card className="space-y-3">
            <h3 className="text-lg font-bold text-primary border-b border-border pb-2">
              Request Summary
            </h3>
            <div className="text-xs space-y-2">
              <div>
                <p className="text-ink-muted">Vehicle</p>
                <p className="font-bold text-ink">
                  {draft.vehicleBrand && draft.vehicleModel
                    ? `${draft.vehicleBrand} ${draft.vehicleModel} (${draft.vehicleYear})`
                    : 'Not selected yet'}
                </p>
                <p className="text-ink-muted">
                  {draft.bodyClass} • {draft.paintType}
                </p>
              </div>
              <div>
                <p className="text-ink-muted">Services</p>
                <p className="font-bold text-ink">
                  {selectedServices.map((s) => s.name).join(' + ')}
                </p>
              </div>
              <div>
                <p className="text-ink-muted">Preferred Drop-Off</p>
                <p className="font-bold text-ink">
                  {formatDate(draft.scheduledDate)} • {draft.scheduledTime}
                </p>
              </div>
            </div>
            <p className="text-[11px] text-ink-muted pt-2 border-t border-border">
              Next step: add damage items and photos to view indicative Price Guide ranges.
            </p>
          </Card>
        </aside>
      </div>
    </AppShell>
  );
};
