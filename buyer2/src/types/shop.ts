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
  country: string;
  email: string;
  phone: string;
  hours: string;
  supportChannels: string[];
};

export type ShopData = {
  id: string;
  slug: string;
  name: string;
  status: string;
  description: string;
  tagline: string;
  isVerified: boolean;
  verificationLevel: string;
  viewMode?: "shop" | "serviceProvider";
  media: ShopMedia;
  rating: number;
  reviewsCount: number;
  followersCount: number;
  wishlistCount: number;
  categories: string[];
  tags: ShopTag[];
  seller: ShopSeller;
  stats: ShopStats;
  business: ShopBusiness;
  contact: ShopContact;
  delivery: ShopDelivery;
  policies: ShopPolicies;
  badges: string[];
  createdAt: string;
  updatedAt: string;
  sellerId?: string;
  sellerUserId?: string;
  ownerName?: string;
  ownerPhotoUrl?: string;
};
