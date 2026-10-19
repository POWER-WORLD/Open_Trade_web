export type ShopTag = {
  name: string;
  color: string;
};

export type ShopSeller = {
  avatar: string;
  profilePhotoUrl?: string;
  name: string;
  fullName?: string;
  ownerName?: string;
  ownerPhotoUrl?: string;
  role: string;
  experienceYears: number;
  userId?: string;
  user_id?: string;
};

export type ShopStats = {
  productsCount: number;
  yearsInBusiness: number;
  totalSales: string;
  ordersCompleted: number;
  responseRate: number;
  avgResponseTimeHours: number;
  repeatCustomerRate: number;
};

export type ShopMedia = {
  bannerImage: string;
  logoImage: string;
  gallery: string[];
};

export type ShopPolicies = {
  returnPolicy: string;
  shippingPolicy: string;
  cancellationPolicy: string;
  warrantyPolicy: string;
};

export type ShopDelivery = {
  deliveryType: string[];
  estimatedDeliveryDays: string;
  internationalShipping: boolean;
  cashOnDelivery: boolean;
};

export type ShopBusiness = {
  registration: string;
  taxId: string;
  type: string;
  established: number;
  certifications: string[];
};

export type ShopContact = {
  address: string;
  city: string;
  state?: string;
  country: string;
  email: string;
  phone: string;
  hours: string;
  supportChannels: string[];
};

export type ShopData = {
  // Canonical fields (SSOT)
  shop_id: string;
  seller_id: string;
  shop_name: string;
  shop_slug: string;
  shop_logo_url: string;
  shop_banner_url: string;
  seller_full_name: string;
  seller_profile_image: string;
  shop_description: string;
  shop_address: string;
  shop_city: string;
  shop_state: string;
  shop_country: string;
  shop_pin_code: string;
  shop_status: string;
  shop_visibility: string;
  distance?: string;

  // Legacy / projection fields (optional for compatibility)
  id?: string;
  slug?: string;
  name?: string;
  status?: string;
  description?: string;
  tagline?: string;
  isVerified?: boolean;
  verificationLevel?: string;
  viewMode?: "shop" | "serviceProvider";
  media?: ShopMedia;
  rating?: number;
  reviewsCount?: number;
  followersCount?: number;
  wishlistCount?: number;
  seller_space_categories?: string[];
  seller_space_subcategories?: string[];
  tags?: ShopTag[];
  seller?: ShopSeller;
  stats?: ShopStats;
  business?: ShopBusiness;
  contact?: ShopContact;
  delivery?: ShopDelivery;
  policies?: ShopPolicies;
  badges?: string[];
  createdAt?: string;
  updatedAt?: string;
  sellerUserId?: string;
  ownerName?: string;
  ownerPhotoUrl?: string;
};
