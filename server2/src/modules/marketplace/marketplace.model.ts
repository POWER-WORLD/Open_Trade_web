// Clean TypeScript types for Marketplace catalog projections
// Canonical catalog is mastered exclusively in Seller Backend (opentrade_seller_db).
// Buyer Backend (server2) stores ZERO duplicate collections in its MongoDB database.

export interface IMarketplaceShop {
  id: string; // shopId
  slug: string;
  name: string;
  status: string;
  description: string;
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
  followersCount: number;
  wishlistCount: number;
  categories: string[];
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
  sellerId: string;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

export interface IMarketplaceProvider {
  id: string; // shopId / providerId
  name: string;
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
  followersCount: number;
  bookingCount: number;
  categories: string[];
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
  sellerId: string;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

export interface IMarketplaceProduct {
  id: string; // product_id
  sellerId: string;
  sellerUserId: string;
  shopId: string;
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
  id: string; // service_id
  providerId: string; // shopId
  sellerId: string;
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
