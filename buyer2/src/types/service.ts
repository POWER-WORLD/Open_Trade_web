export type ServiceMedia = {
  thumbnail: string;
  images: string[];
};

export type ServicePricing = {
  type: string;
  currency: string;
  basePrice: number;
  hourlyRate: number;
  inspectionFee: number;
  discountPercent?: number;
};

export type ServiceDuration = {
  estimatedMinutes: number;
  maxMinutes: number;
};

export type ServiceAvailability = {
  days: string[];
  timeSlots: string[];
  emergencyAvailable: boolean;
};

export type ServiceData = {
  id: string;
  providerId: string;
  sellerId?: string;
  sellerUserId?: string;
  name: string;
  slug: string;
  category: string;
  subCategory: string;
  description: string;
  media: ServiceMedia;
  pricing: ServicePricing;
  duration: ServiceDuration;
  availability: ServiceAvailability;
  serviceAreas: string[];
  features?: string[];
  requirements?: string[];
  process?: string[];
  rating: number;
  reviewsCount: number;
  bookingCount: number;
  tags: string[];
  status: string;
  createdAt: string;
  updatedAt: string;
};