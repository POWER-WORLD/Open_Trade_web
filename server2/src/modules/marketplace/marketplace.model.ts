import mongoose, { Schema, Document } from 'mongoose';

// --- Marketplace Shop Model ---
export interface IMarketplaceShop extends Document {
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
  isValid: boolean;
  validationErrors: string[];
  syncStatus: 'synced' | 'failed';
  lastSyncedAt: Date;
}

const shopSchema = new Schema<IMarketplaceShop>(
  {
    id: { type: String, required: true, unique: true, index: true },
    slug: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true },
    status: { type: String, required: true, default: 'draft', index: true },
    description: { type: String, default: '' },
    tagline: { type: String, default: '' },
    isVerified: { type: Boolean, default: false },
    verificationLevel: { type: String, default: 'Basic' },
    viewMode: { type: String, enum: ['shop', 'serviceProvider'], default: 'shop' },
    media: {
      bannerImage: { type: String, default: '' },
      logoImage: { type: String, default: '' },
      gallery: { type: [String], default: [] },
    },
    rating: { type: Number, default: 0 },
    reviewsCount: { type: Number, default: 0 },
    followersCount: { type: Number, default: 0 },
    wishlistCount: { type: Number, default: 0 },
    categories: { type: [String], default: [] },
    tags: [
      {
        name: { type: String, required: true },
        color: { type: String, required: true },
      },
    ],
    seller: {
      avatar: { type: String, default: '' },
      name: { type: String, default: '' },
      role: { type: String, default: '' },
      experienceYears: { type: Number, default: 0 },
      userId: { type: String, default: '' },
    },
    stats: {
      productsCount: { type: Number, default: 0 },
      yearsInBusiness: { type: Number, default: 0 },
      totalSales: { type: String, default: '0' },
      ordersCompleted: { type: Number, default: 0 },
      responseRate: { type: Number, default: 0 },
      avgResponseTimeHours: { type: Number, default: 0 },
      repeatCustomerRate: { type: Number, default: 0 },
    },
    business: {
      registration: { type: String, default: '' },
      taxId: { type: String, default: '' },
      type: { type: String, default: '' },
      established: { type: Number, default: 2021 },
      certifications: { type: [String], default: [] },
    },
    contact: {
      address: { type: String, default: '' },
      city: { type: String, default: '' },
      country: { type: String, default: '' },
      email: { type: String, default: '' },
      phone: { type: String, default: '' },
      hours: { type: String, default: '' },
      supportChannels: { type: [String], default: [] },
    },
    delivery: {
      deliveryType: { type: [String], default: [] },
      estimatedDeliveryDays: { type: String, default: '' },
      internationalShipping: { type: Boolean, default: false },
      cashOnDelivery: { type: Boolean, default: false },
    },
    policies: {
      returnPolicy: { type: String, default: '' },
      shippingPolicy: { type: String, default: '' },
      cancellationPolicy: { type: String, default: '' },
      warrantyPolicy: { type: String, default: '' },
    },
    badges: { type: [String], default: [] },
    sellerUserId: { type: String, default: '', index: true },
    sellerId: { type: String, default: '', index: true },
    isValid: { type: Boolean, default: true, index: true },
    validationErrors: { type: [String], default: [] },
    syncStatus: { type: String, enum: ['synced', 'failed'], default: 'synced', index: true },
    lastSyncedAt: { type: Date, default: Date.now },
  },
  { timestamps: true, collection: 'marketplace_shops' },
);

// --- Marketplace Provider Model ---
export interface IMarketplaceProvider extends Document {
  id: string; // shopId/providerId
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
    yearsOfExperience: number;
    jobsCompleted: number;
    responseRate: number;
    avgResponseTimeHours: number;
  };
  pricing: {
    pricingType: string;
    currency: string;
  };
  serviceAreas: string[];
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
    supportChannels: string[];
  };
  availability: {
    workingDays: string[];
    workingHours: string;
    emergencyAvailable: boolean;
  };
  policies: {
    cancellationPolicy: string;
    reschedulePolicy: string;
    serviceGuarantee: string;
  };
  social: {
    website: string;
  };
  badges: string[];
  sellerUserId: string;
  sellerId: string;
  isValid: boolean;
  validationErrors: string[];
  syncStatus: 'synced' | 'failed';
  lastSyncedAt: Date;
}

const providerSchema = new Schema<IMarketplaceProvider>(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, index: true },
    status: { type: String, required: true, default: 'draft', index: true },
    tagline: { type: String, default: '' },
    description: { type: String, default: '' },
    isVerified: { type: Boolean, default: false },
    verificationLevel: { type: String, default: 'Basic' },
    media: {
      bannerImage: { type: String, default: '' },
      logoImage: { type: String, default: '' },
      gallery: { type: [String], default: [] },
    },
    rating: { type: Number, default: 0 },
    reviewsCount: { type: Number, default: 0 },
    followersCount: { type: Number, default: 0 },
    bookingCount: { type: Number, default: 0 },
    categories: { type: [String], default: [] },
    tags: [
      {
        name: { type: String, required: true },
        color: { type: String, required: true },
      },
    ],
    provider: {
      avatar: { type: String, default: '' },
      name: { type: String, default: '' },
      role: { type: String, default: '' },
      experienceYears: { type: Number, default: 0 },
      userId: { type: String, default: '' },
    },
    stats: {
      servicesCount: { type: Number, default: 0 },
      yearsOfExperience: { type: Number, default: 0 },
      jobsCompleted: { type: Number, default: 0 },
      responseRate: { type: Number, default: 0 },
      avgResponseTimeHours: { type: Number, default: 0 },
    },
    pricing: {
      pricingType: { type: String, default: 'hourly' },
      currency: { type: String, default: 'USD' },
    },
    serviceAreas: { type: [String], default: [] },
    business: {
      registration: { type: String, default: '' },
      taxId: { type: String, default: '' },
      type: { type: String, default: '' },
      established: { type: Number, default: 2021 },
      certifications: { type: [String], default: [] },
    },
    contact: {
      address: { type: String, default: '' },
      city: { type: String, default: '' },
      country: { type: String, default: '' },
      email: { type: String, default: '' },
      phone: { type: String, default: '' },
      supportChannels: { type: [String], default: [] },
    },
    availability: {
      workingDays: { type: [String], default: [] },
      workingHours: { type: String, default: '' },
      emergencyAvailable: { type: Boolean, default: false },
    },
    policies: {
      cancellationPolicy: { type: String, default: '' },
      reschedulePolicy: { type: String, default: '' },
      serviceGuarantee: { type: String, default: '' },
    },
    social: {
      website: { type: String, default: '' },
    },
    badges: { type: [String], default: [] },
    sellerUserId: { type: String, default: '', index: true },
    sellerId: { type: String, default: '', index: true },
    isValid: { type: Boolean, default: true, index: true },
    validationErrors: { type: [String], default: [] },
    syncStatus: { type: String, enum: ['synced', 'failed'], default: 'synced', index: true },
    lastSyncedAt: { type: Date, default: Date.now },
  },
  { timestamps: true, collection: 'marketplace_providers' },
);

// --- Marketplace Product Model ---
export interface IMarketplaceProduct extends Document {
  id: string; // productId
  shopId: string;
  sellerId: string;
  sellerUserId: string;
  name: string;
  slug: string;
  brand: string;
  category: string;
  subCategory: string;
  description: string;
  media: {
    thumbnail: string;
    images: string[];
  };
  pricing: {
    currency: string;
    price: number;
    discountPrice: number;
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
  createdAt: string;
  updatedAt: string;
  isValid: boolean;
  validationErrors: string[];
  syncStatus: 'synced' | 'failed';
  lastSyncedAt: Date;
}

const productSchema = new Schema<IMarketplaceProduct>(
  {
    id: { type: String, required: true, unique: true, index: true },
    shopId: { type: String, required: true, index: true },
    sellerId: { type: String, default: '', index: true },
    sellerUserId: { type: String, default: '', index: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, index: true },
    brand: { type: String, default: '' },
    category: { type: String, default: 'general', index: true },
    subCategory: { type: String, default: '' },
    description: { type: String, default: '' },
    media: {
      thumbnail: { type: String, default: '' },
      images: { type: [String], default: [] },
    },
    pricing: {
      currency: { type: String, default: 'USD' },
      price: { type: Number, default: 0 },
      discountPrice: { type: Number, default: 0 },
      discountPercent: { type: Number, default: 0 },
    },
    stock: {
      inStock: { type: Boolean, default: false },
      quantity: { type: Number, default: 0 },
      sku: { type: String, default: '' },
    },
    variants: [
      {
        name: { type: String, required: true },
        options: { type: [String], default: [] },
      },
    ],
    specifications: { type: Map, of: String, default: {} },
    rating: { type: Number, default: 0 },
    reviewsCount: { type: Number, default: 0 },
    soldCount: { type: Number, default: 0 },
    shipping: {
      freeShipping: { type: Boolean, default: false },
      estimatedDays: { type: String, default: '' },
    },
    warranty: { type: String, default: '' },
    tags: { type: [String], default: [] },
    status: { type: String, required: true, default: 'draft', index: true },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
    isValid: { type: Boolean, default: true, index: true },
    validationErrors: { type: [String], default: [] },
    syncStatus: { type: String, enum: ['synced', 'failed'], default: 'synced', index: true },
    lastSyncedAt: { type: Date, default: Date.now },
  },
  { timestamps: true, collection: 'marketplace_products' },
);

// --- Marketplace Service Model ---
export interface IMarketplaceService extends Document {
  id: string; // serviceId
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
  createdAt: string;
  updatedAt: string;
  isValid: boolean;
  validationErrors: string[];
  syncStatus: 'synced' | 'failed';
  lastSyncedAt: Date;
}

const serviceSchema = new Schema<IMarketplaceService>(
  {
    id: { type: String, required: true, unique: true, index: true },
    providerId: { type: String, required: true, index: true },
    sellerId: { type: String, default: '', index: true },
    sellerUserId: { type: String, default: '', index: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, index: true },
    category: { type: String, default: 'general', index: true },
    subCategory: { type: String, default: '' },
    description: { type: String, default: '' },
    media: {
      thumbnail: { type: String, default: '' },
      images: { type: [String], default: [] },
    },
    pricing: {
      type: { type: String, default: 'fixed' },
      currency: { type: String, default: 'USD' },
      basePrice: { type: Number, default: 0 },
      listPrice: { type: Number, default: 0 },
      salePrice: { type: Number, default: 0 },
      hourlyRate: { type: Number, default: 0 },
      inspectionFee: { type: Number, default: 0 },
      discountPercent: { type: Number, default: 0 },
    },
    duration: {
      estimatedMinutes: { type: Number, default: 60 },
      maxMinutes: { type: Number, default: 180 },
    },
    availability: {
      days: { type: [String], default: [] },
      timeSlots: { type: [String], default: [] },
      emergencyAvailable: { type: Boolean, default: false },
    },
    serviceAreas: { type: [String], default: [] },
    features: { type: [String], default: [] },
    requirements: { type: [String], default: [] },
    process: { type: [String], default: [] },
    rating: { type: Number, default: 0 },
    reviewsCount: { type: Number, default: 0 },
    bookingCount: { type: Number, default: 0 },
    tags: { type: [String], default: [] },
    status: { type: String, required: true, default: 'draft', index: true },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
    isValid: { type: Boolean, default: true, index: true },
    validationErrors: { type: [String], default: [] },
    syncStatus: { type: String, enum: ['synced', 'failed'], default: 'synced', index: true },
    lastSyncedAt: { type: Date, default: Date.now },
  },
  { timestamps: true, collection: 'marketplace_services' },
);

// --- Marketplace Sync Log Model ---
export interface IMarketplaceSyncLog extends Document {
  entityId: string;
  entityType: 'product' | 'service' | 'shop' | 'provider';
  action: 'create' | 'update' | 'delete' | 'rebuild';
  status: 'success' | 'failed';
  errorDetails?: string;
  timestamp: Date;
}

const syncLogSchema = new Schema<IMarketplaceSyncLog>(
  {
    entityId: { type: String, required: true, index: true },
    entityType: { type: String, enum: ['product', 'service', 'shop', 'provider'], required: true, index: true },
    action: { type: String, enum: ['create', 'update', 'delete', 'rebuild'], required: true },
    status: { type: String, enum: ['success', 'failed'], required: true, index: true },
    errorDetails: { type: String },
    timestamp: { type: Date, default: Date.now, index: true },
  },
  { collection: 'marketplace_sync_logs' },
);

export const MarketplaceShopModel = mongoose.model<IMarketplaceShop>('MarketplaceShop', shopSchema);
export const MarketplaceProviderModel = mongoose.model<IMarketplaceProvider>('MarketplaceProvider', providerSchema);
export const MarketplaceProductModel = mongoose.model<IMarketplaceProduct>('MarketplaceProduct', productSchema);
export const MarketplaceServiceModel = mongoose.model<IMarketplaceService>('MarketplaceService', serviceSchema);
export const MarketplaceSyncLogModel = mongoose.model<IMarketplaceSyncLog>('MarketplaceSyncLog', syncLogSchema);
