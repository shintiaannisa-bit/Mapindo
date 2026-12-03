import { QUOTE_EXPIRY_DAYS } from '../config/priceGuide';
import {
  AppNotification,
  Booking,
  BookingStatus,
  DamageItem,
  PaymentMethodType,
  QCResult,
  Quote,
  QuoteAddOn,
  QuoteLineItem,
  REPAIR_FLOW_STAGES,
  Review,
  TimelineStep,
} from '../types';
import { addWorkingDays, formatCurrency, generateBookingCode } from '../utils/format';
import { storage } from './storage';

const ALLOWED_FORWARD_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  Submitted: ['Quoted'],
  Quoted: ['Approved', 'Declined', 'Expired', 'Submitted'],
  Approved: ['Received'],
  Declined: [],
  Expired: [],
  Received: ['Inspection'],
  Inspection: ['Body Repair', 'Declined'],
  'Body Repair': ['Painting'],
  Painting: ['Quality Check'],
  'Quality Check': ['Ready for Pickup'],
  'Ready for Pickup': ['Completed'],
  Completed: [],
};

/**
 * Validates whether a status transition is allowed.
 * Skipping forward is never allowed. Going backward is only allowed with an explicit reason.
 */
export function isTransitionAllowed(
  from: BookingStatus,
  to: BookingStatus,
  reason?: string
): { allowed: boolean; error?: string } {
  if (from === to) return { allowed: true };

  if (ALLOWED_FORWARD_TRANSITIONS[from]?.includes(to)) {
    return { allowed: true };
  }

  // Backward transition inside active repair stages requires a reason
  const fromIdx = REPAIR_FLOW_STAGES.indexOf(from);
  const toIdx = REPAIR_FLOW_STAGES.indexOf(to);
  if (fromIdx > 0 && toIdx >= 0 && toIdx < fromIdx) {
    if (!reason || !reason.trim()) {
      return {
        allowed: false,
        error: 'A reason is required when moving a repair back to a previous stage.',
      };
    }
    return { allowed: true };
  }

  return {
    allowed: false,
    error: `Invalid status transition from "${from}" to "${to}".`,
  };
}

function addNotification(notif: Omit<AppNotification, 'id' | 'createdAt' | 'read'>) {
  const all = storage.getNotifications();
  const created: AppNotification = {
    ...notif,
    id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    read: false,
    createdAt: new Date().toISOString(),
  };
  storage.setNotifications([created, ...all]);
}

function buildTimeline(
  activeStage: BookingStatus,
  prevTimeline: TimelineStep[],
  note?: string,
  photoUrl?: string
): TimelineStep[] {
  const targetIndex = REPAIR_FLOW_STAGES.indexOf(activeStage);
  const nowIso = new Date().toISOString();

  return REPAIR_FLOW_STAGES.map((stageName, i) => {
    const prev = prevTimeline.find((t) => t.stage === stageName);
    const isCompleted = targetIndex >= 0 && i < targetIndex;
    const isCurrent = targetIndex >= 0 && i === targetIndex;
    return {
      stage: stageName,
      completed: isCompleted,
      current: isCurrent,
      timestamp: isCurrent
        ? nowIso
        : isCompleted
        ? prev?.timestamp ?? nowIso
        : prev?.timestamp,
      note: isCurrent ? note || prev?.note : prev?.note,
      photoUrl: isCurrent ? photoUrl || prev?.photoUrl : prev?.photoUrl,
    };
  });
}

export const bookingService = {
  getServices() {
    return storage.getServices();
  },

  /** Marks any Quoted bookings past expiresAt as Expired. */
  expireStaleQuotes(): Booking[] {
    const now = Date.now();
    let changed = false;
    const updated = storage.getBookings().map((b) => {
      if (
        b.status === 'Quoted' &&
        b.quote &&
        !b.lockedQuote &&
        new Date(b.quote.expiresAt).getTime() < now
      ) {
        changed = true;
        return { ...b, status: 'Expired' as BookingStatus };
      }
      return b;
    });
    if (changed) storage.setBookings(updated);
    return updated;
  },

  getAll(): Booking[] {
    return this.expireStaleQuotes();
  },

  getByUser(userId: string): Booking[] {
    return this.expireStaleQuotes().filter((b) => b.userId === userId);
  },

  getById(id: string): Booking | undefined {
    return this.expireStaleQuotes().find((b) => b.id === id);
  },

  /** Customer submits a booking request with damage items & photos (status = Submitted). */
  createBooking(payload: {
    userId: string;
    customerName: string;
    vehicle: Booking['vehicle'];
    serviceIds: string[];
    serviceLabel: string;
    scheduledDate: string;
    scheduledTime: string;
    damageItems: DamageItem[];
    accuracyConfirmed: boolean;
  }): Booking {
    if (!payload.accuracyConfirmed) {
      throw new Error('Please confirm that the photos show all damaged areas.');
    }
    if (payload.damageItems.length === 0) {
      throw new Error('Please add at least one damage item.');
    }

    const existing = storage.getBookings();
    const nowIso = new Date().toISOString();
    const bookingCode = generateBookingCode(existing.map((b) => b.bookingCode));

    const timeline: TimelineStep[] = REPAIR_FLOW_STAGES.map((stage) => ({
      stage,
      completed: false,
      current: false,
    }));

    const booking: Booking = {
      id: `bkg-${Date.now()}`,
      bookingCode,
      userId: payload.userId,
      customerName: payload.customerName,
      vehicle: payload.vehicle,
      serviceIds: payload.serviceIds,
      serviceLabel: payload.serviceLabel,
      scheduledDate: payload.scheduledDate,
      scheduledTime: payload.scheduledTime,
      damageItems: payload.damageItems,
      accuracyConfirmed: payload.accuracyConfirmed,
      status: 'Submitted',
      timeline,
      createdAt: nowIso,
    };

    storage.setBookings([booking, ...existing]);

    addNotification({
      userId: payload.userId,
      title: 'Request submitted',
      message: `Your request ${booking.bookingCode} has been submitted and is waiting for our team's final quote.`,
      type: 'booking',
      bookingId: booking.id,
    });

    return booking;
  },

  /** Admin sends final quote (allowed only when Submitted or Quoted and NOT locked). */
  sendQuote(params: {
    bookingId: string;
    items: QuoteLineItem[];
    addOns: QuoteAddOn[];
    discountPercent: number;
    adminNote: string;
  }): Booking {
    const all = storage.getBookings();
    const idx = all.findIndex((b) => b.id === params.bookingId);
    if (idx === -1) throw new Error('Booking not found.');

    const booking = all[idx];
    if (booking.lockedQuote || booking.status === 'Approved') {
      throw new Error('Price is locked after customer approval and cannot be modified.');
    }
    if (booking.status !== 'Submitted' && booking.status !== 'Quoted') {
      throw new Error(`Cannot send quote when status is "${booking.status}".`);
    }

    // Validate outside-guide reason
    for (const item of params.items) {
      if (
        item.guideMax > 0 &&
        (item.finalPrice < item.guideMin || item.finalPrice > item.guideMax) &&
        (!item.outsideGuideReason || !item.outsideGuideReason.trim())
      ) {
        throw new Error(
          `Please provide a short reason for "${item.label}" because its price is outside the guide range.`
        );
      }
    }

    const itemsTotal = params.items.reduce((s, i) => s + i.finalPrice, 0);
    const addOnsTotal = params.addOns.reduce((s, a) => s + a.price, 0);
    const subtotal = itemsTotal + addOnsTotal;
    const discountAmount = Math.round((subtotal * params.discountPercent) / 100);
    const totalAmount = Math.max(0, subtotal - discountAmount);
    const estimatedDays = Math.max(
      1,
      params.items.reduce((max, i) => Math.max(max, i.durationDays), 1)
    );

    const now = new Date();
    const expires = new Date(now.getTime() + QUOTE_EXPIRY_DAYS * 86400000);
    const estimatedCompletionDate = addWorkingDays(
      booking.scheduledDate || now,
      estimatedDays
    );

    const quote: Quote = {
      items: params.items,
      addOns: params.addOns,
      discountPercent: params.discountPercent,
      discountAmount,
      subtotal,
      totalAmount,
      estimatedDays,
      estimatedCompletionDate,
      adminNote: params.adminNote.trim(),
      sentAt: now.toISOString(),
      expiresAt: expires.toISOString(),
    };

    const updated: Booking = {
      ...booking,
      status: 'Quoted',
      additionalPhotosRequested: false,
      quote,
    };

    all[idx] = updated;
    storage.setBookings(all);

    addNotification({
      userId: booking.userId,
      title: 'Your quote is ready',
      message: `Final quote for ${booking.bookingCode} (${formatCurrency(
        totalAmount
      )}) is ready for your approval.`,
      type: 'quote',
      bookingId: booking.id,
    });

    return updated;
  },

  /** Admin requests more photos/info from customer. */
  requestMorePhotos(bookingId: string, reason: string): Booking {
    if (!reason.trim()) throw new Error('Please specify what additional photos or info are needed.');
    const all = storage.getBookings();
    const idx = all.findIndex((b) => b.id === bookingId);
    if (idx === -1) throw new Error('Booking not found.');

    const booking = all[idx];
    if (booking.lockedQuote) {
      throw new Error('Cannot request changes after quote approval.');
    }

    const updated: Booking = {
      ...booking,
      status: 'Submitted',
      additionalPhotosRequested: true,
      additionalPhotosReason: reason.trim(),
    };
    all[idx] = updated;
    storage.setBookings(all);

    addNotification({
      userId: booking.userId,
      title: 'More photos requested',
      message: `Workshop requested additional info for ${booking.bookingCode}: ${reason.trim()}`,
      type: 'quote',
      bookingId: booking.id,
    });

    return updated;
  },

  /** Customer adds photos when requested and re-submits. */
  addCustomerPhotos(bookingId: string, itemId: string, newPhotos: string[]): Booking {
    const all = storage.getBookings();
    const idx = all.findIndex((b) => b.id === bookingId);
    if (idx === -1) throw new Error('Booking not found.');

    const booking = all[idx];
    const updatedItems = booking.damageItems.map((item) =>
      item.id === itemId
        ? { ...item, photos: [...item.photos, ...newPhotos] }
        : item
    );

    const updated: Booking = {
      ...booking,
      damageItems: updatedItems,
      additionalPhotosRequested: false,
      status: 'Submitted',
    };
    all[idx] = updated;
    storage.setBookings(all);
    return updated;
  },

  /** Customer approves quote -> PRICE LOCKED! */
  approveQuote(bookingId: string): Booking {
    const all = this.expireStaleQuotes();
    const idx = all.findIndex((b) => b.id === bookingId);
    if (idx === -1) throw new Error('Booking not found.');

    const booking = all[idx];
    if (booking.status === 'Expired') {
      throw new Error('This quote has expired. Please submit a new request.');
    }
    if (booking.status !== 'Quoted' || !booking.quote) {
      throw new Error('No active quote available to approve.');
    }

    const approvedAt = new Date().toISOString();
    const snapshot: Quote = JSON.parse(
      JSON.stringify({ ...booking.quote, approvedAt })
    );

    const updated: Booking = {
      ...booking,
      status: 'Approved',
      quote: snapshot,
      lockedQuote: snapshot,
    };

    all[idx] = updated;
    storage.setBookings(all);

    addNotification({
      userId: booking.userId,
      title: 'Quote approved & price locked',
      message: `You approved ${booking.bookingCode} for ${formatCurrency(
        snapshot.totalAmount
      )}. Drop off your vehicle on ${booking.scheduledDate}.`,
      type: 'booking',
      bookingId: booking.id,
    });

    return updated;
  },

  /** Customer declines quote with optional reason. */
  declineQuote(bookingId: string, reason?: string): Booking {
    const all = storage.getBookings();
    const idx = all.findIndex((b) => b.id === bookingId);
    if (idx === -1) throw new Error('Booking not found.');

    const booking = all[idx];
    if (booking.lockedQuote) {
      throw new Error('Quote is already approved and locked.');
    }
    if (booking.status !== 'Quoted' || !booking.quote) {
      throw new Error('No active quote to decline.');
    }

    const updated: Booking = {
      ...booking,
      status: 'Declined',
      quote: {
        ...booking.quote,
        declinedAt: new Date().toISOString(),
        declineReason: reason?.trim(),
      },
    };
    all[idx] = updated;
    storage.setBookings(all);
    return updated;
  },

  /** Admin advances repair stage following allowed transitions only. */
  updateRepairProgress(params: {
    bookingId: string;
    stage: BookingStatus;
    note?: string;
    photoUrl?: string;
    reason?: string;
  }): Booking {
    const all = storage.getBookings();
    const idx = all.findIndex((b) => b.id === params.bookingId);
    if (idx === -1) throw new Error('Repair order not found.');

    const booking = all[idx];
    const check = isTransitionAllowed(booking.status, params.stage, params.reason);
    if (!check.allowed) {
      throw new Error(check.error);
    }

    const updatedTimeline = buildTimeline(
      params.stage,
      booking.timeline,
      params.note || params.reason,
      params.photoUrl
    );

    const updated: Booking = {
      ...booking,
      status: params.stage,
      timeline: updatedTimeline,
    };

    all[idx] = updated;
    storage.setBookings(all);

    addNotification({
      userId: booking.userId,
      title: 'Repair update',
      message: `${booking.bookingCode} (${booking.vehicle.brand} ${booking.vehicle.model}) is now at "${params.stage}".`,
      type: 'repair',
      bookingId: booking.id,
    });

    return updated;
  },

  /** Admin runs Inspection verification (Pass or Reject with reason). Never changes price. */
  submitInspection(params: {
    bookingId: string;
    passed: boolean;
    notes: string;
    checkedBy: string;
    rejectionReason?: string;
  }): Booking {
    const all = storage.getBookings();
    const idx = all.findIndex((b) => b.id === params.bookingId);
    if (idx === -1) throw new Error('Order not found.');

    const booking = all[idx];
    if (booking.status !== 'Inspection') {
      throw new Error('Order must be in the Inspection stage.');
    }
    if (!params.passed && (!params.rejectionReason || !params.rejectionReason.trim())) {
      throw new Error('A reason is required when rejecting an inspection.');
    }

    const nextStatus: BookingStatus = params.passed ? 'Body Repair' : 'Declined';
    const noteText = params.passed
      ? params.notes || 'Inspection passed. Moving to Body Repair.'
      : `Inspection rejected: ${params.rejectionReason}`;

    const updated: Booking = {
      ...booking,
      status: nextStatus,
      inspectionResult: {
        passed: params.passed,
        notes: params.notes,
        checkedAt: new Date().toISOString(),
        checkedBy: params.checkedBy,
        rejectionReason: params.rejectionReason?.trim(),
      },
      timeline: buildTimeline(nextStatus, booking.timeline, noteText),
    };

    all[idx] = updated;
    storage.setBookings(all);

    addNotification({
      userId: booking.userId,
      title: params.passed ? 'Inspection passed' : 'Inspection requires re-booking',
      message: params.passed
        ? `${booking.bookingCode} passed workshop inspection and entered Body Repair.`
        : `${booking.bookingCode} inspection rejected: ${params.rejectionReason}`,
      type: 'repair',
      bookingId: booking.id,
    });

    return updated;
  },

  /** QC can ONLY be submitted when booking is at Quality Check stage. */
  submitQC(params: {
    bookingId: string;
    qc: Omit<QCResult, 'checkedAt'>;
  }): Booking {
    const all = storage.getBookings();
    const idx = all.findIndex((b) => b.id === params.bookingId);
    if (idx === -1) throw new Error('Repair order not found.');

    const booking = all[idx];
    if (booking.status !== 'Quality Check') {
      throw new Error('Quality Check can only be submitted at the "Quality Check" stage.');
    }

    const qcResult: QCResult = {
      ...params.qc,
      checkedAt: new Date().toISOString(),
    };

    const nextStatus: BookingStatus = qcResult.passed
      ? 'Ready for Pickup'
      : 'Quality Check';

    const updated: Booking = {
      ...booking,
      status: nextStatus,
      qcResult,
      timeline: buildTimeline(
        nextStatus,
        booking.timeline,
        qcResult.passed
          ? qcResult.notes || 'Passed Quality Check. Ready for pickup.'
          : `QC failed: ${qcResult.notes}`
      ),
    };

    all[idx] = updated;
    storage.setBookings(all);

    addNotification({
      userId: booking.userId,
      title: qcResult.passed ? 'Ready for pickup!' : 'Quality Check update',
      message: qcResult.passed
        ? `${booking.bookingCode} passed Quality Check and is Ready for Pickup.`
        : `${booking.bookingCode} requires additional finishing before pickup.`,
      type: 'repair',
      bookingId: booking.id,
    });

    return updated;
  },

  /** Payment charges EXACTLY the locked approved quote total. */
  processPayment(params: {
    bookingId: string;
    method: PaymentMethodType;
    provider?: string;
  }): Booking {
    const all = storage.getBookings();
    const idx = all.findIndex((b) => b.id === params.bookingId);
    if (idx === -1) throw new Error('Booking not found.');

    const booking = all[idx];
    if (!booking.lockedQuote) {
      throw new Error('Cannot process payment without an approved, locked quote.');
    }

    const amount = booking.lockedQuote.totalAmount;
    const nowIso = new Date().toISOString();
    const updated: Booking = {
      ...booking,
      payment: {
        id: `pay-${Date.now()}`,
        bookingId: booking.id,
        amount,
        method: params.method,
        provider: params.provider,
        status: 'paid',
        paidAt: nowIso,
      },
    };

    all[idx] = updated;
    storage.setBookings(all);

    addNotification({
      userId: booking.userId,
      title: 'Payment received',
      message: `Payment of ${formatCurrency(amount)} for ${booking.bookingCode} was confirmed.`,
      type: 'payment',
      bookingId: booking.id,
    });

    return updated;
  },

  /** Pickup & Review only allowed after QC passes AND payment is paid. */
  submitReview(params: {
    bookingId: string;
    userId: string;
    rating: number;
    comment: string;
  }): Booking {
    const all = storage.getBookings();
    const idx = all.findIndex((b) => b.id === params.bookingId);
    if (idx === -1) throw new Error('Booking not found.');

    const booking = all[idx];
    if (!booking.qcResult?.passed) {
      throw new Error('Pickup & Review is available only after Quality Check passes.');
    }
    if (booking.payment?.status !== 'paid') {
      throw new Error('Please complete payment before Pickup & Review.');
    }

    const review: Review = {
      id: `rev-${Date.now()}`,
      bookingId: booking.id,
      userId: params.userId,
      rating: params.rating,
      comment: params.comment.trim(),
      createdAt: new Date().toISOString(),
    };

    const completedTimeline = booking.timeline.map((t) => ({
      ...t,
      completed: true,
      current: false,
      timestamp: t.timestamp ?? new Date().toISOString(),
    }));

    const updated: Booking = {
      ...booking,
      status: 'Completed',
      timeline: completedTimeline,
      review,
    };

    all[idx] = updated;
    storage.setBookings(all);
    return updated;
  },
};
