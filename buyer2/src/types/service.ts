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
  // Canonical fields (SSOT)
  service_id: string;
  provider_id: string;
  seller_id?: string;
  service_name: string;
  service_slug?: string;
  service_description: string;
  service_price: number;
  service_discount_price?: number;
  service_category_id: string;
  service_subcategory_id: string;
  service_duration_minutes?: number;
  service_status: string;
  service_visibility: string;
  service_images: string[];
  service_created_at?: string;
  service_updated_at?: string;

  // Legacy / projection fields (optional for compatibility)
  id?: string;
  providerId?: string;
  sellerId?: string;
  sellerUserId?: string;
  name?: string;
  slug?: string;
  category?: string;
  subCategory?: string;
  description?: string;
  media?: ServiceMedia;
  pricing?: ServicePricing;
  duration?: ServiceDuration;
  availability?: ServiceAvailability;
  serviceAreas?: string[];
  features?: string[];
  requirements?: string[];
  process?: string[];
  rating?: number;
  reviewsCount?: number;
  bookingCount?: number;
  tags?: string[];
  status?: string;
  createdAt?: string;
  updatedAt?: string;
};