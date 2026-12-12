export type UserRole = 'ADMIN' | 'OWNER' | 'ADVERTISER';
export type AccountStatus = 'ACTIVE' | 'SUSPENDED' | 'PENDING';
export type OwnerVerificationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type HoardingType =
  | 'BILLBOARD'
  | 'UNIPOLE'
  | 'ROOFTOP'
  | 'BUILDING_FACADE'
  | 'ROADSIDE'
  | 'HIGHWAY'
  | 'DIGITAL_BILLBOARD'
  | 'OTHER';

export type LightingStatus = 'FRONT_LIT' | 'BACK_LIT' | 'DIGITAL_LED' | 'NON_LIT';

export type ListingStatus =
  | 'DRAFT'
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'REJECTED'
  | 'INACTIVE';

export type AvailabilityStatus =
  | 'AVAILABLE'
  | 'OCCUPIED'
  | 'RESERVED'
  | 'UNDER_MAINTENANCE'
  | 'INACTIVE';

export type ContractStatus =
  | 'DRAFT'
  | 'ACTIVE'
  | 'RENEWAL_IN_PROGRESS'
  | 'EXPIRED'
  | 'RENEWED'
  | 'TERMINATED';

export type RenewalStatus =
  | 'NOT_STARTED'
  | 'CLIENT_CONTACTED'
  | 'NEGOTIATION'
  | 'RENEWAL_CONFIRMED'
  | 'RENEWAL_REJECTED'
  | 'RENEWED';

export type EnquiryStatus =
  | 'NEW'
  | 'CONTACTED'
  | 'NEGOTIATION'
  | 'QUOTATION_SENT'
  | 'BOOKING_REQUESTED'
  | 'CONFIRMED'
  | 'REJECTED'
  | 'CLOSED';

export type BookingStatus =
  | 'REQUESTED'
  | 'CONFIRMED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'REJECTED';

export type ReservationStatus = 'ACTIVE' | 'CONVERTED' | 'EXPIRED' | 'CANCELLED';

export type PaymentStatus =
  | 'PENDING'
  | 'PARTIALLY_PAID'
  | 'PAID'
  | 'OVERDUE'
  | 'REFUNDED';

export type PaymentMethod = 'BANK_TRANSFER' | 'CHEQUE' | 'UPI' | 'CASH' | 'RAZORPAY' | 'OTHER';

export type EmailDeliveryStatus = 'QUEUED' | 'SENT' | 'FAILED' | 'BOUNCED';

export type ExpiryBucket =
  | 'ACTIVE'
  | 'EXPIRING_90'
  | 'EXPIRING_60'
  | 'EXPIRING_30'
  | 'EXPIRING_7'
  | 'EXPIRED'
  | 'RENEWAL_IN_PROGRESS';

export interface ContractExpiryBreakdown {
  yearsRemaining: number;
  monthsRemaining: number;
  daysRemaining: number;
  totalDaysRemaining: number;
  exactExpiryDate: string;
  bucket: ExpiryBucket;
  isExpired: boolean;
  label: string;
}

export interface DateRange {
  startDate: string | Date;
  endDate: string | Date;
}
