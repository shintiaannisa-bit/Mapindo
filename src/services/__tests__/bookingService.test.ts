import { beforeEach, describe, expect, it } from 'vitest';
import { bookingService, isTransitionAllowed } from '../bookingService';

// Simple in-memory localStorage mock for Vitest node environment
const store: Record<string, string> = {};
globalThis.localStorage = {
  getItem: (key: string) => store[key] ?? null,
  setItem: (key: string, val: string) => {
    store[key] = val;
  },
  removeItem: (key: string) => {
    delete store[key];
  },
  clear: () => {
    Object.keys(store).forEach((k) => delete store[k]);
  },
  key: (i: number) => Object.keys(store)[i] ?? null,
  get length() {
    return Object.keys(store).length;
  },
};

describe('bookingService status transitions & quote lock', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('enforces allowed status transitions and requires reason when moving backward', () => {
    expect(isTransitionAllowed('Submitted', 'Quoted').allowed).toBe(true);
    expect(isTransitionAllowed('Submitted', 'Body Repair').allowed).toBe(false);
    expect(isTransitionAllowed('Approved', 'Received').allowed).toBe(true);
    expect(isTransitionAllowed('Painting', 'Body Repair').allowed).toBe(false);
    expect(isTransitionAllowed('Painting', 'Body Repair', 'Re-do dent').allowed).toBe(true);
  });

  it('locks quote price after customer approval and prevents any subsequent price modification', () => {
    const created = bookingService.createBooking({
      userId: 'user-cust-1',
      customerName: 'Raisha Aindy',
      vehicle: {
        brand: 'Honda',
        model: 'Civic RS',
        year: 2023,
        plateNumber: 'B 1428 KJL',
        bodyClass: 'Sedan',
        paintType: 'Pearl/Tri-coat',
      },
      serviceIds: ['srv-body-repair'],
      serviceLabel: 'Body Repair',
      scheduledDate: '2025-12-10',
      scheduledTime: '10:00',
      damageItems: [
        {
          id: 'di-test',
          panelId: 'front_bumper',
          panelLabel: 'Front Bumper',
          damageTypeId: 'bumper_scuff',
          damageTypeLabel: 'Bumper scuff',
          severity: 'Minor',
          size: '5-15 cm',
          photos: ['data:image/png;base64,abc'],
          indicativeRange: { min: 320000, max: 440000 },
        },
      ],
      accuracyConfirmed: true,
    });

    expect(created.status).toBe('Submitted');

    const quoted = bookingService.sendQuote({
      bookingId: created.id,
      items: [
        {
          id: 'qli-1',
          damageItemId: 'di-test',
          label: 'Bumper scuff',
          panelLabel: 'Front Bumper',
          guideMin: 320000,
          guideMax: 440000,
          finalPrice: 380000,
          durationDays: 1,
        },
      ],
      addOns: [],
      discountPercent: 0,
      adminNote: 'Standard scuff repair.',
    });

    expect(quoted.status).toBe('Quoted');

    const approved = bookingService.approveQuote(created.id);
    expect(approved.status).toBe('Approved');
    expect(approved.lockedQuote?.totalAmount).toBe(380000);

    // Attempting to send another quote after approval MUST throw
    expect(() =>
      bookingService.sendQuote({
        bookingId: created.id,
        items: [
          {
            id: 'qli-1',
            label: 'Bumper scuff',
            panelLabel: 'Front Bumper',
            guideMin: 320000,
            guideMax: 440000,
            finalPrice: 999999,
            durationDays: 1,
          },
        ],
        addOns: [],
        discountPercent: 0,
        adminNote: 'Trying to raise price',
      })
    ).toThrow(/locked/i);

    // Payment must charge exact locked total
    const paid = bookingService.processPayment({
      bookingId: created.id,
      method: 'ewallet',
      provider: 'GoPay',
    });
    expect(paid.payment?.amount).toBe(380000);
  });
});
