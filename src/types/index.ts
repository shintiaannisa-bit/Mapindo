export type UserRole = 'customer' | 'admin';

export type VehicleBodyClass =
  | 'Small/City'
  | 'Hatchback'
  | 'Sedan'
  | 'SUV/MPV'
  | 'Luxury/Premium';

export type PaintType = 'Solid' | 'Metallic' | 'Pearl/Tri-coat';

export type DamageSeverity = 'Minor' | 'Moderate' | 'Severe';

export type DamageSize =
  | 'Under 5 cm'
  | '5-15 cm'
  | '15-30 cm'
  | 'Over 30 cm'
  | 'Entire panel';

export interface SavedPaymentMethod {
  id: string;
  type: 'bank_transfer' | 'ewallet' | 'card';
  label: string;
  detail: string;
  isDefault?: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  password: string;
  role: UserRole;
  avatarUrl?: string;
  savedPaymentMethods: SavedPaymentMethod[];
  points?: number;
  totalEarnedPoints?: number;
}

export interface Vehicle {
  id: string;
  userId: string;
  brand: string;
  model: string;
  year: number;
  plateNumber: string;
  color: string;
  bodyClass: VehicleBodyClass;
  paintType: PaintType;
}

export type ServiceSlug = 'body-repair' | 'car-painting' | 'modification';

export interface Service {
  id: string;
  slug: ServiceSlug;
  name: string;
  shortDescription: string;
  description: string;
  features: string[];
  basePrice: number;
  estimatedDays: string;
  imageUrl: string;
}

export interface DamageItem {
  id: string;
  panelId: string;
  panelLabel: string;
  damageTypeId: string;
  damageTypeLabel: string;
  severity: DamageSeverity;
  size: DamageSize;
  photos: string[];
  description?: string;
  indicativeRange: {
    min: number;
    max: number;
  };
}

export interface QuoteLineItem {
  id: string;
  damageItemId?: string;
  label: string;
  panelLabel: string;
  guideMin: number;
  guideMax: number;
  finalPrice: number;
  durationDays: number;
  outsideGuideReason?: string;
}

export interface QuoteAddOn {
  id: string;
  label: string;
  price: number;
}

export interface Quote {
  items: QuoteLineItem[];
  addOns: QuoteAddOn[];
  discountPercent: number;
  discountAmount: number;
  subtotal: number;
  totalAmount: number;
  estimatedDays: number;
  estimatedCompletionDate: string;
  adminNote: string;
  sentAt: string;
  expiresAt: string;
  approvedAt?: string;
  declinedAt?: string;
  declineReason?: string;
}

export type BookingStatus =
  | 'Submitted'
  | 'Quoted'
  | 'Approved'
  | 'Declined'
  | 'Expired'
  | 'Received'
  | 'Inspection'
  | 'Body Repair'
  | 'Painting'
  | 'Quality Check'
  | 'Ready for Pickup'
  | 'Completed';

export const REPAIR_FLOW_STAGES: BookingStatus[] = [
  'Received',
  'Inspection',
  'Body Repair',
  'Painting',
  'Quality Check',
  'Ready for Pickup',
];

export interface TimelineStep {
  stage: BookingStatus;
  completed: boolean;
  current: boolean;
  timestamp?: string;
  note?: string;
  photoUrl?: string;
}

export interface InspectionResult {
  passed: boolean;
  notes: string;
  checkedAt: string;
  checkedBy: string;
  rejectionReason?: string;
}

export interface QCResult {
  bodyCondition: boolean;
  paintingResult: boolean;
  finalInspection: boolean;
  notes: string;
  passed: boolean;
  checkedAt: string;
  checkedBy: string;
}

export type PaymentMethodType = 'bank_transfer' | 'ewallet' | 'card';

export interface Payment {
  id: string;
  bookingId: string;
  amount: number;
  method: PaymentMethodType;
  provider?: string;
  status: 'pending' | 'paid';
  paidAt?: string;
}

export interface Review {
  id: string;
  bookingId: string;
  userId: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface Booking {
  id: string;
  bookingCode: string;
  userId: string;
  customerName: string;
  vehicle: {
    brand: string;
    model: string;
    year: number;
    plateNumber: string;
    color?: string;
    bodyClass: VehicleBodyClass;
    paintType: PaintType;
  };
  serviceIds: string[];
  serviceLabel: string;
  scheduledDate: string;
  scheduledTime: string;
  damageItems: DamageItem[];
  additionalPhotosRequested?: boolean;
  additionalPhotosReason?: string;
  accuracyConfirmed: boolean;
  status: BookingStatus;
  /** Latest quote sent by admin (editable only while Quoted, before Approved) */
  quote?: Quote;
  /** Immutable snapshot locked when customer approves the quote */
  lockedQuote?: Quote;
  timeline: TimelineStep[];
  inspectionResult?: InspectionResult;
  qcResult?: QCResult;
  payment?: Payment;
  review?: Review;
  createdAt: string;
}

export type NotificationType = 'booking' | 'quote' | 'repair' | 'payment' | 'system';

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  bookingId?: string;
  read: boolean;
  createdAt: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  message: string;
}

// ===================== GAMIFICATION TYPES =====================
export type MemberTier = 'Bronze' | 'Silver' | 'Gold';

export interface RewardItem {
  id: number;
  title: string;
  description: string;
  pointsRequired: number;
  discountValue: number;
}

export interface UserReward {
  id: number;
  userId: string;
  rewardId: number;
  rewardTitle: string;
  voucherCode: string;
  status: 'available' | 'used';
  redeemedAt: string;
}