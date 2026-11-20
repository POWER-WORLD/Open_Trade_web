export type ProviderTag = {
  name: string;
  color?: string;
};

export type ProviderMedia = {
  bannerImage?: string;
  logoImage?: string;
  gallery?: string[];
};

export type ProviderProfile = {
  avatar?: string;
  profilePhotoUrl?: string;
  name?: string;
  fullName?: string;
  ownerName?: string;
  ownerPhotoUrl?: string;
  role?: string;
  experienceYears?: number;
  userId?: string;
  user_id?: string;
};

export type ProviderStats = {
  servicesCount?: number;
  yearsOfExperience?: number;
  jobsCompleted?: number;
  responseRate?: number;
  avgResponseTimeHours?: number;
};

export type ProviderPricing = {
  pricingType?: string;
  currency?: string;
};

export type ProviderBusiness = {
  registration?: string;
  taxId?: string;
  type?: string;
  established?: number;
  certifications?: string[];
};

export type ProviderContact = {
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  email?: string;
  phone?: string;
  supportChannels?: string[];
};

export type ProviderAvailability = {
  workingDays?: string[];
  workingHours?: string;
  emergencyAvailable?: boolean;
};

export type ProviderPolicies = {
  cancellationPolicy?: string;
  reschedulePolicy?: string;
  serviceGuarantee?: string;
};

export type ProviderSocial = {
  website?: string;
  instagram?: string;
  facebook?: string;
};

export type ServiceProviderData = {
  // Canonical fields (SSOT)
  provider_id: string;
  seller_id: string;
  provider_name: string;
  provider_slug?: string;
  shop_slug?: string;
  provider_email?: string;
  provider_phone_number?: string;
  provider_logo_url?: string;
  provider_banner_url?: string;
  provider_description?: string;
  provider_experience?: number;
  provider_rating?: number;
  provider_status?: string;
  shop_type?: string;
  shopType?: string;
  seller_type?: string;
  sellerType?: string;
  sellerRole?: string;
  seller_role?: string;
  isHybrid?: boolean;
  distance?: string;
  responseTime?: string;
  response_time?: string;

  // Legacy / projection fields (optional for compatibility)
  id?: string;
  name?: string;
  slug?: string;
  status?: string;
  tagline?: string;
  description?: string;
  isVerified?: boolean;
  verificationLevel?: string;
  media?: ProviderMedia;
  rating?: number;
  reviewsCount?: number;
  followersCount?: number;
  bookingCount?: number;
  seller_space_categories?: string[];
  seller_space_subcategories?: string[];
  tags?: ProviderTag[];
  provider?: ProviderProfile;
  stats?: ProviderStats;
  pricing?: ProviderPricing;
  serviceAreas?: string[];
  business?: ProviderBusiness;
  contact?: ProviderContact;
  availability?: ProviderAvailability;
  policies?: ProviderPolicies;
  social?: ProviderSocial;
  badges?: string[];
  sellerUserId?: string;
  ownerName?: string;
  ownerPhotoUrl?: string;
};
