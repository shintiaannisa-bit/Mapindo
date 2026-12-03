import { create } from 'zustand';
import { DamageItem, PaintType, VehicleBodyClass } from '../types';

interface BookingDraftState {
  vehicleBrand: string;
  vehicleModel: string;
  vehicleYear: number;
  plateNumber: string;
  bodyClass: VehicleBodyClass;
  paintType: PaintType;
  serviceIds: string[];
  scheduledDate: string;
  scheduledTime: string;
  damageItems: DamageItem[];
  accuracyConfirmed: boolean;

  setVehicle: (data: {
    brand: string;
    model: string;
    year: number;
    plateNumber: string;
    bodyClass: VehicleBodyClass;
    paintType: PaintType;
  }) => void;
  setServiceIds: (ids: string[]) => void;
  setSchedule: (date: string, time: string) => void;
  setDamageItems: (items: DamageItem[]) => void;
  addDamageItem: (item: DamageItem) => void;
  removeDamageItem: (id: string) => void;
  setAccuracyConfirmed: (confirmed: boolean) => void;
  resetDraft: () => void;
}

const initialState = {
  vehicleBrand: '',
  vehicleModel: '',
  vehicleYear: new Date().getFullYear(),
  plateNumber: '',
  bodyClass: 'Hatchback' as VehicleBodyClass,
  paintType: 'Metallic' as PaintType,
  serviceIds: ['srv-body-repair'],
  scheduledDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
  scheduledTime: '10:00',
  damageItems: [] as DamageItem[],
  accuracyConfirmed: false,
};

export const useBookingDraftStore = create<BookingDraftState>((set) => ({
  ...initialState,

  setVehicle: (data) =>
    set({
      vehicleBrand: data.brand,
      vehicleModel: data.model,
      vehicleYear: data.year,
      plateNumber: data.plateNumber,
      bodyClass: data.bodyClass,
      paintType: data.paintType,
    }),

  setServiceIds: (serviceIds) => set({ serviceIds }),

  setSchedule: (scheduledDate, scheduledTime) =>
    set({ scheduledDate, scheduledTime }),

  setDamageItems: (damageItems) => set({ damageItems }),

  addDamageItem: (item) =>
    set((s) => ({ damageItems: [...s.damageItems, item] })),

  removeDamageItem: (id) =>
    set((s) => ({ damageItems: s.damageItems.filter((i) => i.id !== id) })),

  setAccuracyConfirmed: (accuracyConfirmed) => set({ accuracyConfirmed }),

  resetDraft: () => set(initialState),
}));
