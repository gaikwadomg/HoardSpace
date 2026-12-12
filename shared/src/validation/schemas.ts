import { z } from 'zod';

export const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().toLowerCase(),
  phone: z.string().trim().min(8).max(20),
  password: z.string().min(8).max(128),
  role: z.enum(['OWNER', 'ADVERTISER']),
  companyName: z.string().trim().min(2).max(150),
  gstNumber: z.string().trim().max(30).optional().or(z.literal('')),
  city: z.string().trim().max(80).optional().or(z.literal('')),
  state: z.string().trim().max(80).optional().or(z.literal('')),
  address: z.string().trim().max(300).optional().or(z.literal('')),
});

export const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1),
});

export const hoardingCreateSchema = z.object({
  title: z.string().trim().min(5).max(160),
  description: z.string().trim().min(20).max(4000),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  locality: z.string().trim().min(2).max(120),
  fullAddress: z.string().trim().min(5).max(300),
  pinCode: z.string().trim().regex(/^\d{6}$/, 'PIN code must be 6 digits'),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  widthFt: z.coerce.number().positive().max(500),
  heightFt: z.coerce.number().positive().max(500),
  hoardingType: z.enum([
    'BILLBOARD',
    'UNIPOLE',
    'ROOFTOP',
    'BUILDING_FACADE',
    'ROADSIDE',
    'HIGHWAY',
    'DIGITAL_BILLBOARD',
    'OTHER',
  ]),
  monthlyPrice: z.coerce.number().positive(),
  yearlyPrice: z.coerce.number().positive(),
  lightingStatus: z.enum(['FRONT_LIT', 'BACK_LIT', 'DIGITAL_LED', 'NON_LIT']),
  trafficVisibility: z.string().trim().min(3).max(200),
  nearbyLandmarks: z.string().trim().min(2).max(300),
  advertisingPermissions: z.string().trim().min(2).max(300),
  imageUrls: z.array(z.string().min(1)).optional(),
});

export const hoardingUpdateSchema = hoardingCreateSchema.partial().extend({
  availabilityStatus: z
    .enum(['AVAILABLE', 'OCCUPIED', 'RESERVED', 'UNDER_MAINTENANCE', 'INACTIVE'])
    .optional(),
});

export const contractCreateSchema = z
  .object({
    hoardingId: z.string().min(1),
    advertiserId: z.string().min(1),
    clientCompanyName: z.string().trim().min(2).max(150),
    contactPerson: z.string().trim().min(2).max(100),
    email: z.string().trim().email().toLowerCase(),
    phone: z.string().trim().min(8).max(20),
    startDate: z.string().min(8),
    endDate: z.string().min(8),
    signedDate: z.string().optional(),
    monthlyRentalAmount: z.coerce.number().positive(),
    totalContractValue: z.coerce.number().positive(),
    securityDeposit: z.coerce.number().min(0).default(0),
    notes: z.string().max(2000).optional(),
  })
  .refine((data) => new Date(data.endDate) >= new Date(data.startDate), {
    message: 'End date must be on or after start date',
    path: ['endDate'],
  });

export const contractRenewSchema = z
  .object({
    renewalStatus: z.enum([
      'NOT_STARTED',
      'CLIENT_CONTACTED',
      'NEGOTIATION',
      'RENEWAL_CONFIRMED',
      'RENEWAL_REJECTED',
      'RENEWED',
    ]),
    newStartDate: z.string().optional(),
    newEndDate: z.string().optional(),
    newMonthlyRentalAmount: z.coerce.number().positive().optional(),
    newTotalContractValue: z.coerce.number().positive().optional(),
    securityDeposit: z.coerce.number().min(0).optional(),
    notes: z.string().max(2000).optional(),
  })
  .refine(
    (data) => {
      if (data.renewalStatus === 'RENEWED') {
        return Boolean(data.newStartDate && data.newEndDate && data.newMonthlyRentalAmount);
      }
      return true;
    },
    { message: 'New start date, end date, and rental amount are required when completing renewal' }
  );

export const enquiryCreateSchema = z
  .object({
    hoardingId: z.string().min(1),
    name: z.string().trim().min(2).max(100),
    company: z.string().trim().min(2).max(150),
    email: z.string().trim().email().toLowerCase(),
    phone: z.string().trim().min(8).max(20),
    campaignStartDate: z.string().min(8),
    campaignEndDate: z.string().min(8),
    budget: z.coerce.number().positive(),
    requirements: z.string().trim().min(5).max(2000),
  })
  .refine((data) => new Date(data.campaignEndDate) >= new Date(data.campaignStartDate), {
    message: 'Campaign end date must be on or after start date',
    path: ['campaignEndDate'],
  });

export const bookingCreateSchema = z
  .object({
    hoardingId: z.string().min(1),
    startDate: z.string().min(8),
    endDate: z.string().min(8),
    agreedMonthlyPrice: z.coerce.number().positive().optional(),
    notes: z.string().max(1000).optional(),
  })
  .refine((data) => new Date(data.endDate) >= new Date(data.startDate), {
    message: 'End date must be on or after start date',
    path: ['endDate'],
  });

export const paymentCreateSchema = z.object({
  contractId: z.string().min(1),
  amountDue: z.coerce.number().min(0),
  amountReceived: z.coerce.number().min(0),
  paymentDate: z.string().optional(),
  paymentMethod: z.enum(['BANK_TRANSFER', 'CHEQUE', 'UPI', 'CASH', 'RAZORPAY', 'OTHER']),
  transactionReference: z.string().trim().max(120).optional(),
  paymentStatus: z.enum(['PENDING', 'PARTIALLY_PAID', 'PAID', 'OVERDUE', 'REFUNDED']),
  notes: z.string().max(1000).optional(),
});

export const reviewCreateSchema = z.object({
  hoardingId: z.string().min(1),
  bookingId: z.string().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().min(3).max(120).optional(),
  comment: z.string().trim().min(10).max(2000),
});

export const platformSettingsSchema = z.object({
  reminderDays: z.array(z.number().int().min(-365).max(365)).min(1),
  timezone: z.string().min(3).max(60),
  reservationHoldHours: z.coerce.number().int().min(1).max(168),
  supportEmail: z.string().email(),
  supportPhone: z.string().min(8).max(20),
});
