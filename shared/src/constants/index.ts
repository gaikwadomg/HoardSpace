import type {
  AvailabilityStatus,
  ContractStatus,
  EnquiryStatus,
  HoardingType,
  LightingStatus,
  ListingStatus,
  PaymentStatus,
  RenewalStatus,
} from '../types';

export const APP_TIMEZONE = 'Asia/Kolkata';

export const DEFAULT_REMINDER_DAYS = [90, 60, 30, 7, 0, -1] as const;

export const HOARDING_TYPES: { value: HoardingType; label: string; description: string }[] = [
  { value: 'BILLBOARD', label: 'Billboard', description: 'High-impact large format city billboards' },
  { value: 'UNIPOLE', label: 'Unipole', description: 'Elevated single-pole highway & arterial signs' },
  { value: 'ROOFTOP', label: 'Rooftop', description: 'Skyline rooftop displays overlooking intersections' },
  { value: 'BUILDING_FACADE', label: 'Building Facade', description: 'Large-format commercial tower wraps' },
  { value: 'ROADSIDE', label: 'Roadside', description: 'Eye-level backlit avenue & transit frames' },
  { value: 'HIGHWAY', label: 'Highway', description: 'Expressway & inter-city corridor gantries' },
  { value: 'DIGITAL_BILLBOARD', label: 'Digital Billboard', description: 'Programmable LED full-motion screens' },
  { value: 'OTHER', label: 'Other', description: 'Gantries, bridge panels & transit media' },
];

export const LIGHTING_OPTIONS: { value: LightingStatus; label: string }[] = [
  { value: 'FRONT_LIT', label: 'Front Lit' },
  { value: 'BACK_LIT', label: 'Back Lit' },
  { value: 'DIGITAL_LED', label: 'Digital LED' },
  { value: 'NON_LIT', label: 'Non Lit' },
];

export const LISTING_STATUSES: ListingStatus[] = [
  'DRAFT',
  'PENDING_APPROVAL',
  'APPROVED',
  'REJECTED',
  'INACTIVE',
];

export const AVAILABILITY_STATUSES: AvailabilityStatus[] = [
  'AVAILABLE',
  'OCCUPIED',
  'RESERVED',
  'UNDER_MAINTENANCE',
  'INACTIVE',
];

export const CONTRACT_STATUSES: ContractStatus[] = [
  'DRAFT',
  'ACTIVE',
  'RENEWAL_IN_PROGRESS',
  'EXPIRED',
  'RENEWED',
  'TERMINATED',
];

export const RENEWAL_STATUSES: RenewalStatus[] = [
  'NOT_STARTED',
  'CLIENT_CONTACTED',
  'NEGOTIATION',
  'RENEWAL_CONFIRMED',
  'RENEWAL_REJECTED',
  'RENEWED',
];

export const ENQUIRY_STATUSES: EnquiryStatus[] = [
  'NEW',
  'CONTACTED',
  'NEGOTIATION',
  'QUOTATION_SENT',
  'BOOKING_REQUESTED',
  'CONFIRMED',
  'REJECTED',
  'CLOSED',
];

export const PAYMENT_STATUSES: PaymentStatus[] = [
  'PENDING',
  'PARTIALLY_PAID',
  'PAID',
  'OVERDUE',
  'REFUNDED',
];

export const MAJOR_INDIAN_CITIES = [
  { city: 'Mumbai', state: 'Maharashtra', lat: 19.076, lng: 72.8777 },
  { city: 'Delhi NCR', state: 'Delhi', lat: 28.6139, lng: 77.209 },
  { city: 'Bengaluru', state: 'Karnataka', lat: 12.9716, lng: 77.5946 },
  { city: 'Pune', state: 'Maharashtra', lat: 18.5204, lng: 73.8567 },
  { city: 'Hyderabad', state: 'Telangana', lat: 17.385, lng: 78.4867 },
  { city: 'Ahmedabad', state: 'Gujarat', lat: 23.0225, lng: 72.5714 },
  { city: 'Chennai', state: 'Tamil Nadu', lat: 13.0827, lng: 80.2707 },
  { city: 'Kolkata', state: 'West Bengal', lat: 22.5726, lng: 88.3639 },
] as const;
