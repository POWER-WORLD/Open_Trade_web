// Clean TypeScript types for Marketplace catalog projections
// Canonical catalog is mastered exclusively in Seller Backend (opentrade_seller_db).
// Buyer Backend (server2) stores ZERO duplicate collections in its MongoDB database.

export interface IMarketplaceShop {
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

  // Projection / UI helper properties
  id: string; // shop_id
  slug: string; // shop_slug
  name: string; // shop_name
  status: string; // shop_status
  description: string; // shop_description
  tagline: string;
  isVerified: boolean;
  verificationLevel: string;
  viewMode: 'shop' | 'serviceProvider';
  media: {
    bannerImage: string;
    logoImage: string;
    gallery: string[];
  };
  rating: number;
  reviewsCount: number;
  reviews_count?: number;
  products_count?: number;
  followersCount: number;
  wishlistCount: number;
  seller_space_categories: string[];
  seller_space_subcategories?: string[];
  tags: Array<{ name: string; color: string }>;
  seller: {
    avatar: string;
    name: string;
    role: string;
    experienceYears: number;
    userId: string;
  };
  stats: {
    productsCount: number;
    yearsInBusiness: number;
    totalSales: string;
    ordersCompleted: number;
    responseRate: number;
    avgResponseTimeHours: number;
    repeatCustomerRate: number;
  };
  business: {
    registration: string;
    taxId: string;
    type: string;
    established: number;
    certifications: string[];
  };
  contact: {
    address: string;
    city: string;
    country: string;
    email: string;
    phone: string;
    hours: string;
    supportChannels: string[];
  };
  delivery: {
    deliveryType: string[];
    estimatedDeliveryDays: string;
    internationalShipping: boolean;
    cashOnDelivery: boolean;
  };
  policies: {
    returnPolicy: string;
    shippingPolicy: string;
    cancellationPolicy: string;
    warrantyPolicy: string;
  };
  badges: string[];
  sellerUserId: string;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

export interface IMarketplaceProvider {
  // Canonical fields (SSOT)
  provider_id: string;
  seller_id: string;
  provider_name: string;
  provider_email: string;
  provider_phone_number: string;
  provider_logo_url: string;
  provider_banner_url: string;
  provider_description: string;
  provider_experience: number;
  provider_rating: number;
  provider_status: string;

  // Projection / UI helper properties
  id: string; // provider_id
  name: string; // provider_name
  slug: string;
  status: string;
  tagline: string;
  description: string;
  isVerified: boolean;
  verificationLevel: string;
  media: {
    bannerImage: string;
    logoImage: string;
    gallery: string[];
  };
  rating: number;
  reviewsCount: number;
  reviews_count?: number;
  products_count?: number;
  followersCount: number;
  bookingCount: number;
  seller_space_categories: string[];
  seller_space_subcategories?: string[];
  tags: Array<{ name: string; color: string }>;
  provider: {
    avatar: string;
    name: string;
    role: string;
    experienceYears: number;
    userId: string;
  };
  stats: {
    servicesCount: number;
    yearsInBusiness: number;
    completedBookings: number;
    responseRate: number;
    avgResponseTimeHours: number;
    satisfactionRate: number;
  };
  contact: {
    address: string;
    city: string;
    country: string;
    email: string;
    phone: string;
    hours: string;
    supportChannels: string[];
  };
  serviceAreas: string[];
  policies: {
    cancellationPolicy: string;
    reschedulePolicy: string;
    warrantyPolicy: string;
  };
  sellerUserId: string;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

export interface IMarketplaceProduct {
  // Canonical fields (SSOT)
  product_id: string;
  shop_id: string;
  seller_id: string;
  product_name: string;
  product_slug: string;
  product_description: string;
  product_price: number;
  product_discount_price: number;
  product_category_id: string;
  product_subcategory_id: string;
  product_brand_id: string;
  product_status: string;
  product_visibility: string;
  product_stock_quantity: number;
  product_images: string[];

  // Projection / UI helper properties
  id: string; // product_id
  sellerUserId: string;
  name: string;
  slug: string;
  brand: string;
  description: string;
  category: string;
  subCategory: string;
  media: {
    thumbnail: string;
    images: string[];
  };
  pricing: {
    currency: string;
    basePrice: number;
    listPrice?: number;
    salePrice?: number;
    discountPercent: number;
  };
  stock: {
    inStock: boolean;
    quantity: number;
    sku: string;
  };
  variants?: Array<{
    name: string;
    options: string[];
  }>;
  specifications?: Record<string, string>;
  rating: number;
  reviewsCount: number;
  reviews_count?: number;
  soldCount: number;
  shipping: {
    freeShipping: boolean;
    estimatedDays: string;
  };
  warranty?: string;
  tags: string[];
  status: string;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

export interface IMarketplaceService {
  // Canonical fields (SSOT)
  service_id: string;
  provider_id: string;
  seller_id: string;
  service_name: string;
  service_description: string;
  service_price: number;
  service_category_id: string;
  service_subcategory_id: string;
  service_status: string;
  service_visibility: string;
  service_images: string[];

  // Projection / UI helper properties
  id: string; // service_id
  sellerUserId: string;
  name: string;
  slug: string;
  category: string;
  subCategory: string;
  description: string;
  media: {
    thumbnail: string;
    images: string[];
  };
  pricing: {
    type: string;
    currency: string;
    basePrice: number;
    listPrice?: number;
    salePrice?: number;
    hourlyRate: number;
    inspectionFee: number;
    discountPercent?: number;
  };
  duration: {
    estimatedMinutes: number;
    maxMinutes: number;
  };
  availability: {
    days: string[];
    timeSlots: string[];
    emergencyAvailable: boolean;
  };
  serviceAreas: string[];
  features?: string[];
  requirements?: string[];
  process?: string[];
  rating: number;
  reviewsCount: number;
  reviews_count?: number;
  services_count?: number;
  bookingCount: number;
  tags: string[];
  status: string;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

export interface IMarketplaceSyncLog {
  entityId: string;
  entityType: 'product' | 'service' | 'shop' | 'provider';
  action: 'create' | 'update' | 'delete' | 'rebuild';
  status: 'success' | 'failed';
  errorDetails?: string;
  timestamp: Date | string;
}
