export interface HoardingImage {
  id: string;
  url: string;
  caption?: string | null;
  isPrimary: boolean;
}

export interface HoardingOwnerSummary {
  id: string;
  fullName: string;
  ownerProfile?: {
    companyName: string;
    verificationStatus: string;
    averageRating: number;
    totalReviews: number;
  } | null;
}

export interface HoardingItem {
  id: string;
  hoardingCode: string;
  ownerId: string;
  title: string;
  description: string;
  city: string;
  state: string;
  locality: string;
  fullAddress: string;
  pinCode: string;
  latitude: number;
  longitude: number;
  widthFt: number;
  heightFt: number;
  hoardingType: string;
  monthlyPrice: number;
  yearlyPrice: number;
  lightingStatus: string;
  trafficVisibility: string;
  nearbyLandmarks: string;
  advertisingPermissions: string;
  listingStatus: string;
  availabilityStatus: string;
  isAvailableForSelectedDates?: boolean;
  averageRating: number;
  reviewCount: number;
  isFeatured?: boolean;
  images: HoardingImage[];
  owner?: HoardingOwnerSummary;
}
