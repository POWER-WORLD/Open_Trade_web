import mongoose, { type Connection } from 'mongoose';
import { Pool } from 'pg';

import { env } from '../../config/env';
import { AppError } from '../../utils/appError';

type ShopTag = {
  name: string;
  color: string;
};

type ShopData = {
  id: string;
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
  tags: ShopTag[];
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
  createdAt: string;
  updatedAt: string;
  sellerUserId: string;
  sellerId: string;
};

type ProductData = {
  id: string;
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
};

type ServiceData = {
  id: string;
  providerId: string;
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
};

type ServiceProviderData = {
  id: string;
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
};

type MarketplaceSnapshot = {
  shops: ShopData[];
  products: ProductData[];
  services: ServiceData[];
  providers: ServiceProviderData[];
};

type SellerUserRow = {
  user_id: string;
  seller_id: string | null;
  full_name: string;
  profile_photo_url: string | null;
  email_verified: boolean;
  phone_verified: boolean;
  created_at: Date;
  updated_at: Date;
};

type SellerShopDoc = {
  sellerId?: string;
  shopId?: string;
  spaceName?: string;
  spaceType?: string;
  shopLogoUrl?: string;
  coverBannerImageUrl?: string;
  shopDescription?: string;
  establishedYear?: number;
  businessEmail?: string;
  businessPhone?: string;
  customerSupportNumber?: string;
  locationType?: string;
  status?: string;
  categories?: unknown;
  subcategories?: unknown;
  shopImages?: unknown;
  storeAddress?: unknown;
  operatingHours?: unknown;
  createdAt?: Date | string;
  updatedAt?: Date | string;
};

type SellerProductDoc = {
  product_id?: string;
  shopId?: string;
  productName?: string;
  description?: string;
  price?: number;
  images?: unknown;
  status?: string;
  attributes?: unknown;
  createdAt?: Date | string;
  updatedAt?: Date | string;
};

type SellerServiceDoc = {
  service_id?: string;
  shopId?: string;
  serviceName?: string;
  description?: string;
  category?: string;
  subcategory?: string;
  price?: number;
  location?: unknown;
  images?: unknown;
  status?: string;
  attributes?: unknown;
  createdAt?: Date | string;
  updatedAt?: Date | string;
};

const FALLBACK_BANNER_IMAGE =
  'https://images.unsplash.com/photo-1521791136064-7986c2920216?w=800&q=80';
const FALLBACK_THUMBNAIL_IMAGE =
  'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&q=80';
const TAG_COLORS = [
  'green',
  'teal',
  'blue',
  'orange',
  'red',
  'yellow',
  'gray',
  'slate',
  'pink',
  'purple',
  'rose',
  'indigo',
  'sky',
  'lime',
  'amber',
  'cyan',
  'violet',
  'fuchsia',
  'stone',
];
const DEFAULT_SERVICE_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DEFAULT_SERVICE_SLOTS = ['09:00', '12:00', '15:00'];
const SNAPSHOT_CACHE_TTL_MS = 60_000;
const CLOUDINARY_HOST = 'res.cloudinary.com';

let sellerPgPool: Pool | null = null;
let sellerMongoConnectionPromise: Promise<Connection> | null = null;
let marketplaceSnapshotCache: { snapshot: MarketplaceSnapshot; cachedAt: number } | null = null;

function asString(value: unknown, fallback = ''): string {
  if (typeof value !== 'string') {
    return fallback;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

function asNumber(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === 'string') {
    const parsed = Number.parseFloat(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return fallback;
}

function asBoolean(value: unknown, fallback = false): boolean {
  if (typeof value === 'boolean') {
    return value;
  }

  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === 'true') {
      return true;
    }
    if (normalized === 'false') {
      return false;
    }
  }

  return fallback;
}

function asRecord(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {};
  }

  return value as Record<string, unknown>;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter((entry): entry is string => typeof entry === 'string')
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
}

function isBase64Payload(value: string): boolean {
  const compact = value.replace(/\s+/g, '');
  return compact.length > 100 && /^[A-Za-z0-9+/]+={0,2}$/.test(compact);
}

function asImageSource(value: unknown): string {
  if (typeof value === 'string') {
    const source = value.trim();

    if (!source) {
      return '';
    }

    if (source.startsWith('{')) {
      try {
        return asImageSource(JSON.parse(source));
      } catch {
        return source;
      }
    }

    return source;
  }

  const record = asRecord(value);
  const candidateKeys = ['secure_url', 'url', 'src', 'image', 'imageUrl', 'image_url'];

  for (const key of candidateKeys) {
    const candidate = record[key];
    if (typeof candidate === 'string' && candidate.trim()) {
      return candidate.trim();
    }
  }

  return '';
}

function normalizeCloudinarySource(source: string): string {
  if (!source) {
    return source;
  }

  if (source.startsWith(`http://${CLOUDINARY_HOST}/`)) {
    return source.replace(/^http:\/\//i, 'https://');
  }

  if (source.startsWith(`//${CLOUDINARY_HOST}/`)) {
    return `https:${source}`;
  }

  if (source.startsWith(`${CLOUDINARY_HOST}/`)) {
    return `https://${source}`;
  }

  return source;
}

function asImageArray(value: unknown, fallbackMime = 'image/jpeg'): string[] {
  const rawItems = Array.isArray(value) ? value : [value];

  if (rawItems.length === 0) {
    return [];
  }

  const images: string[] = [];
  let dataPrefix = `data:${fallbackMime};base64,`;

  for (const item of rawItems) {
    const source = normalizeCloudinarySource(asImageSource(item));

    if (!source) {
      continue;
    }

    const prefixMatch = source.match(/^data:image\/[A-Za-z0-9.+-]+;base64,?$/i);
    if (prefixMatch) {
      dataPrefix = source.endsWith(',') ? source : `${source},`;
      continue;
    }

    if (source.startsWith('data:image/')) {
      images.push(source);
      continue;
    }

    if (source.startsWith('http://') || source.startsWith('https://') || source.startsWith('/')) {
      images.push(source);
      continue;
    }

    if (isBase64Payload(source)) {
      images.push(`${dataPrefix}${source}`);
      continue;
    }

    images.push(source);
  }

  return Array.from(new Set(images));
}

function slugify(raw: string, fallbackPrefix: string): string {
  const value = asString(raw)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return value.length > 0 ? value : `${fallbackPrefix}-${Date.now()}`;
}

function normalizeCategory(value: string): string {
  return value
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function titleCase(value: string): string {
  return value
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function hashCode(value: string): number {
  let hash = 0;
  for (const char of value) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }
  return hash;
}

function seededInt(seed: string, min: number, max: number): number {
  if (max <= min) {
    return min;
  }

  return min + (hashCode(seed) % (max - min + 1));
}

function seededFloat(seed: string, min: number, max: number, precision = 1): number {
  if (max <= min) {
    return min;
  }

  const ratio = hashCode(seed) / 0xffffffff;
  const value = min + ratio * (max - min);
  return Number(value.toFixed(precision));
}

function toIsoDate(value: unknown, fallback: Date): string {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString();
  }

  if (typeof value === 'string') {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString();
    }
  }

  return fallback.toISOString();
}

function pickFirstString(record: Record<string, unknown>, keys: string[], fallback = ''): string {
  for (const key of keys) {
    const value = asString(record[key]);
    if (value.length > 0) {
      return value;
    }
  }

  return fallback;
}

function normalizeSpaceType(spaceType: unknown): 'goods' | 'services' | 'hybrid_seller' | 'unknown' {
  const value = asString(spaceType).toLowerCase();

  if (value === 'goods') {
    return 'goods';
  }

  if (value === 'service' || value === 'services') {
    return 'services';
  }

  if (value === 'hybrid' || value === 'hybrid_seller') {
    return 'hybrid_seller';
  }

  return 'unknown';
}

function isActiveStatus(status: unknown): boolean {
  const value = asString(status, 'active').toLowerCase();
  return value === 'active';
}

function ensureSellerPgPool(): Pool {
  if (sellerPgPool) {
    return sellerPgPool;
  }

  if (!env.sellerPostgresDatabaseUrl) {
    throw new AppError(503, 'Seller PostgreSQL is not configured.');
  }

  sellerPgPool = new Pool({
    connectionString: env.sellerPostgresDatabaseUrl,
    ssl: { rejectUnauthorized: false },
    max: 8,
    idleTimeoutMillis: 30_000,
  });

  return sellerPgPool;
}

async function ensureSellerMongoConnection(): Promise<Connection> {
  if (sellerMongoConnectionPromise) {
    return sellerMongoConnectionPromise;
  }

  if (!env.sellerMongoDatabaseUrl) {
    throw new AppError(503, 'Seller MongoDB is not configured.');
  }

  const connection = mongoose.createConnection(env.sellerMongoDatabaseUrl, {
    dbName: env.sellerMongoDatabaseName,
    autoIndex: false,
  });

  sellerMongoConnectionPromise = connection.asPromise();
  return sellerMongoConnectionPromise;
}

async function fetchSellerUsersBySellerId(): Promise<Map<string, SellerUserRow>> {
  const pool = ensureSellerPgPool();

  const result = await pool.query<SellerUserRow>(`
    SELECT
      user_id,
      seller_id,
      full_name,
      profile_photo_url,
      email_verified,
      phone_verified,
      created_at,
      updated_at
    FROM public.seller_users
  `);

  const sellerUsers = new Map<string, SellerUserRow>();

  for (const row of result.rows) {
    const sellerId = asString(row.seller_id);
    if (sellerId.length > 0) {
      sellerUsers.set(sellerId, row);
    }
  }

  return sellerUsers;
}

async function fetchSellerMarketplaceDocuments(): Promise<{
  shopDocs: SellerShopDoc[];
  productDocs: SellerProductDoc[];
  serviceDocs: SellerServiceDoc[];
}> {
  const sellerConnection = await ensureSellerMongoConnection();
  const db = sellerConnection.db;

  if (!db) {
    throw new AppError(503, 'Seller MongoDB connection is unavailable.');
  }

  const [shopDocs, productDocs, serviceDocs] = await Promise.all([
    db.collection<SellerShopDoc>('sellershops').find({}).toArray(),
    db.collection<SellerProductDoc>('products').find({}).toArray(),
    db.collection<SellerServiceDoc>('services').find({}).toArray(),
  ]);

  return {
    shopDocs,
    productDocs,
    serviceDocs,
  };
}

function buildTagSet(categories: string[]): ShopTag[] {
  return categories.slice(0, 5).map((category, index) => ({
    name: titleCase(category),
    color: TAG_COLORS[index % TAG_COLORS.length] ?? 'gray',
  }));
}

function roundPrice(value: number): number {
  return Number(value.toFixed(2));
}

async function buildMarketplaceSnapshot(): Promise<MarketplaceSnapshot> {
  const now = new Date();
  const sellerUsersBySellerId = await fetchSellerUsersBySellerId();
  const { shopDocs, productDocs, serviceDocs } = await fetchSellerMarketplaceDocuments();

  const activeShopDocs = shopDocs.filter((shopDoc) => isActiveStatus(shopDoc.status));
  const activeProductDocs = productDocs.filter((productDoc) => isActiveStatus(productDoc.status));
  const activeServiceDocs = serviceDocs.filter((serviceDoc) => isActiveStatus(serviceDoc.status));

  const productCountByShopId = new Map<string, number>();
  for (const productDoc of activeProductDocs) {
    const shopId = asString(productDoc.shopId);
    if (!shopId) {
      continue;
    }

    productCountByShopId.set(shopId, (productCountByShopId.get(shopId) ?? 0) + 1);
  }

  const serviceCountByShopId = new Map<string, number>();
  for (const serviceDoc of activeServiceDocs) {
    const shopId = asString(serviceDoc.shopId);
    if (!shopId) {
      continue;
    }

    serviceCountByShopId.set(shopId, (serviceCountByShopId.get(shopId) ?? 0) + 1);
  }

  const shops: ShopData[] = [];
  const providers: ServiceProviderData[] = [];
  const sellerIdByShopId = new Map<string, string>();
  const sellerUserIdByShopId = new Map<string, string>();
  const shopByShopId = new Map<string, ShopData>();

  for (const shopDoc of activeShopDocs) {
    const shopId = asString(shopDoc.shopId);
    const sellerId = asString(shopDoc.sellerId);

    if (!shopId || !sellerId) {
      continue;
    }

    const spaceName = asString(shopDoc.spaceName, `Shop ${shopId.slice(-6)}`);
    const normalizedSpaceType = normalizeSpaceType(shopDoc.spaceType);
    const isShop = normalizedSpaceType === 'goods' || normalizedSpaceType === 'hybrid_seller';
    const isProvider = normalizedSpaceType === 'services' || normalizedSpaceType === 'hybrid_seller';

    if (!isShop && !isProvider) {
      continue;
    }

    const categories = asStringArray(shopDoc.categories).map(normalizeCategory);
    const normalizedCategories = categories.filter((category) => category.length > 0);
    const subcategories = asStringArray(shopDoc.subcategories).map(normalizeCategory);
    const normalizedSubcategories = subcategories.filter((category) => category.length > 0);
    const storeAddress = asRecord(shopDoc.storeAddress);
    const operatingHours = asRecord(shopDoc.operatingHours);
    const sellerUser = sellerUsersBySellerId.get(sellerId) ?? null;
    const sellerUserId = asString(sellerUser?.user_id);
    const logoImage = asString(shopDoc.shopLogoUrl, FALLBACK_THUMBNAIL_IMAGE);
    const bannerImage = asString(shopDoc.coverBannerImageUrl, FALLBACK_BANNER_IMAGE);
    const gallery = asImageArray(shopDoc.shopImages);
    const establishedYearValue = Math.trunc(asNumber(shopDoc.establishedYear, 2021));
    const establishedYear =
      establishedYearValue >= 1900 && establishedYearValue <= now.getUTCFullYear()
        ? establishedYearValue
        : 2021;
    const yearsInBusiness = Math.max(1, now.getUTCFullYear() - establishedYear + 1);
    const createdAt = toIsoDate(shopDoc.createdAt, now);
    const updatedAt = toIsoDate(shopDoc.updatedAt, now);
    const rating = seededFloat(`${shopId}:rating`, 4.2, 4.9);
    const reviewsCount = seededInt(`${shopId}:reviews`, 25, 1450);
    const followersCount = seededInt(`${shopId}:followers`, 120, 9500);
    const wishlistCount = seededInt(`${shopId}:wishlist`, 35, 2200);
    const productCount = productCountByShopId.get(shopId) ?? 0;
    const serviceCount = serviceCountByShopId.get(shopId) ?? 0;
    const isVerified = Boolean(sellerUser?.email_verified && sellerUser?.phone_verified);
    const shopTagline =
      normalizedCategories.length > 0
        ? `${titleCase(normalizedCategories[0] ?? 'Marketplace')} specialist`
        : 'Trusted marketplace seller';
    const addressLine = pickFirstString(storeAddress, ['addressLine1', 'address_line_1', 'line1']);
    const city = pickFirstString(storeAddress, ['city', 'cityName', 'city_name'], 'City');
    const country = pickFirstString(storeAddress, ['country', 'countryCode', 'country_code'], 'Country');

    sellerIdByShopId.set(shopId, sellerId);
    sellerUserIdByShopId.set(shopId, sellerUserId);

    if (isShop) {
      const shopData: ShopData = {
        id: shopId,
        slug: slugify(`${spaceName}-${shopId.slice(-6)}`, 'shop'),
        name: spaceName,
        status: asString(shopDoc.status, 'active'),
        description: asString(shopDoc.shopDescription, `${spaceName} marketplace storefront.`),
        tagline: shopTagline,
        isVerified,
        verificationLevel: isVerified ? 'Verified' : 'Basic',
        viewMode: 'shop',
        media: {
          bannerImage,
          logoImage,
          gallery: gallery.length > 0 ? gallery : [bannerImage],
        },
        rating,
        reviewsCount,
        followersCount,
        wishlistCount,
        categories: normalizedCategories,
        tags: buildTagSet(normalizedCategories),
        seller: {
          avatar: asString(sellerUser?.profile_photo_url, logoImage),
          name: asString(sellerUser?.full_name, spaceName),
          role: normalizedSpaceType === 'hybrid_seller' ? 'hybrid_seller' : 'goods_seller',
          experienceYears: Math.max(1, yearsInBusiness),
          userId: sellerUserId,
        },
        stats: {
          productsCount: productCount,
          yearsInBusiness,
          totalSales: `${seededInt(`${shopId}:sales`, 1_500, 120_000).toLocaleString()}+`,
          ordersCompleted: seededInt(`${shopId}:orders`, 250, 20_000),
          responseRate: seededInt(`${shopId}:response`, 87, 99),
          avgResponseTimeHours: seededInt(`${shopId}:response-hours`, 1, 8),
          repeatCustomerRate: seededInt(`${shopId}:repeat`, 15, 72),
        },
        business: {
          registration: sellerId,
          taxId: `TAX-${shopId.slice(-6)}`,
          type: normalizedSpaceType,
          established: establishedYear,
          certifications: ['Verified Seller'],
        },
        contact: {
          address: addressLine || city,
          city,
          country,
          email: asString(shopDoc.businessEmail, 'support@opentrade.com'),
          phone: asString(shopDoc.businessPhone, asString(shopDoc.customerSupportNumber, 'N/A')),
          hours:
            pickFirstString(operatingHours, ['summary', 'hours'], 'Mon-Sat 09:00-18:00') ||
            'Mon-Sat 09:00-18:00',
          supportChannels: ['chat', 'phone', 'email'],
        },
        delivery: {
          deliveryType: ['standard', 'express'],
          estimatedDeliveryDays: `${seededInt(`${shopId}:delivery-min`, 2, 4)}-${seededInt(
            `${shopId}:delivery-max`,
            5,
            9,
          )} business days`,
          internationalShipping: seededInt(`${shopId}:intl`, 0, 1) === 1,
          cashOnDelivery: seededInt(`${shopId}:cod`, 0, 1) === 1,
        },
        policies: {
          returnPolicy: 'Returns accepted within 30 days for eligible items.',
          shippingPolicy: 'Shipping timelines depend on destination and product type.',
          cancellationPolicy: 'Orders can be canceled before dispatch.',
          warrantyPolicy: 'Warranty terms vary by product listing.',
        },
        badges: isVerified ? ['verified'] : ['active'],
        createdAt,
        updatedAt,
        sellerUserId,
        sellerId,
      };

      shops.push(shopData);
      shopByShopId.set(shopId, shopData);
    }

    if (isProvider) {
      const providerCategories =
        normalizedCategories.length > 0 ? normalizedCategories : ['professional_service'];
      const providerData: ServiceProviderData = {
        id: shopId,
        name: spaceName,
        slug: slugify(`${spaceName}-${shopId.slice(-6)}`, 'provider'),
        status: asString(shopDoc.status, 'active'),
        tagline: shopTagline,
        description: asString(shopDoc.shopDescription, `${spaceName} service provider profile.`),
        isVerified,
        verificationLevel: isVerified ? 'Verified' : 'Basic',
        media: {
          bannerImage,
          logoImage,
          gallery: gallery.length > 0 ? gallery : [bannerImage],
        },
        rating,
        reviewsCount,
        followersCount,
        bookingCount: seededInt(`${shopId}:bookings`, 60, 10_000),
        categories: providerCategories,
        tags: buildTagSet(providerCategories),
        provider: {
          avatar: asString(sellerUser?.profile_photo_url, logoImage),
          name: asString(sellerUser?.full_name, spaceName),
          role: normalizedSpaceType === 'hybrid_seller' ? 'hybrid_provider' : 'service_provider',
          experienceYears: yearsInBusiness,
          userId: sellerUserId,
        },
        stats: {
          servicesCount: serviceCount,
          yearsOfExperience: yearsInBusiness,
          jobsCompleted: seededInt(`${shopId}:jobs`, 90, 8_000),
          responseRate: seededInt(`${shopId}:provider-response`, 88, 99),
          avgResponseTimeHours: seededInt(`${shopId}:provider-rh`, 1, 6),
        },
        pricing: {
          pricingType: 'hourly',
          currency: 'USD',
        },
        serviceAreas: [city, country, 'remote'].filter((value) => value.length > 0),
        business: {
          registration: sellerId,
          taxId: `TAX-${shopId.slice(-6)}`,
          type: normalizedSpaceType,
          established: establishedYear,
          certifications: ['Verified Provider'],
        },
        contact: {
          address: addressLine || city,
          city,
          country,
          email: asString(shopDoc.businessEmail, 'support@opentrade.com'),
          phone: asString(shopDoc.businessPhone, asString(shopDoc.customerSupportNumber, 'N/A')),
          supportChannels: ['chat', 'phone', 'email'],
        },
        availability: {
          workingDays: Object.keys(operatingHours).length > 0 ? Object.keys(operatingHours) : DEFAULT_SERVICE_DAYS,
          workingHours:
            pickFirstString(operatingHours, ['summary', 'hours'], 'Mon-Sat 09:00-18:00') ||
            'Mon-Sat 09:00-18:00',
          emergencyAvailable: seededInt(`${shopId}:emergency`, 0, 1) === 1,
        },
        policies: {
          cancellationPolicy: 'Free cancellation up to 24h before service window.',
          reschedulePolicy: 'One free reschedule request per booking.',
          serviceGuarantee: 'Quality assurance with service revisit if needed.',
        },
        social: {
          website: `https://opentrade.com/provider/${shopId.toLowerCase()}`,
        },
        badges: isVerified ? ['verified'] : ['active'],
        sellerUserId,
        sellerId,
      };

      providers.push(providerData);
    }
  }

  const products: ProductData[] = [];

  for (const productDoc of activeProductDocs) {
    const id = asString(productDoc.product_id);
    const shopId = asString(productDoc.shopId);

    if (!id || !shopId) {
      continue;
    }

    const attributes = asRecord(productDoc.attributes);
    const productName = asString(productDoc.productName, `Product ${id.slice(-6)}`);
    const rawCategory = asString(attributes.category, asString(attributes.sellerType, 'general'));
    const rawSubcategory = asString(attributes.subcategory, asString(attributes.sellerSubType, 'general'));
    const category = normalizeCategory(rawCategory || 'general');
    const subCategory = normalizeCategory(rawSubcategory || 'general');
    const imageList = asImageArray(productDoc.images);
    const shop = shopByShopId.get(shopId);
    const thumbnail = imageList[0] ?? shop?.media.logoImage ?? FALLBACK_THUMBNAIL_IMAGE;
    const basePrice = Math.max(
      0,
      asNumber(productDoc.price, asNumber(attributes.price, asNumber(attributes.exFactoryPrice, 0))),
    );
    const discountPercent = Math.max(0, Math.min(80, Math.round(asNumber(attributes.discountPercent, 0))));
    const discountPrice = discountPercent > 0 ? roundPrice(basePrice * (1 - discountPercent / 100)) : 0;
    const quantity = Math.max(0, Math.round(asNumber(attributes.stock, asNumber(attributes.availableStock, 100))));
    const currency = asString(attributes.currency, 'USD').toUpperCase();
    const createdAt = toIsoDate(productDoc.createdAt, now);
    const updatedAt = toIsoDate(productDoc.updatedAt, now);
    const rawVariantList = Array.isArray(attributes.variants) ? attributes.variants : [];
    const variants: Array<{ name: string; options: string[] }> = [];

    for (const variant of rawVariantList) {
      const record = asRecord(variant);
      const variantName = asString(record.name);
      const options = asStringArray(record.options);

      if (!variantName || options.length === 0) {
        continue;
      }

      variants.push({
        name: variantName,
        options,
      });
    }

    const sellerId = sellerIdByShopId.get(shopId) ?? '';
    const sellerUserId = sellerUserIdByShopId.get(shopId) ?? '';
    const specifications: Record<string, string> = {};
    const specificationFields: Array<[string, string]> = [
      ['Manufacturer', asString(attributes.manufacturerBrand)],
      ['Model', asString(attributes.modelOrVariant)],
      ['Packaging', asString(attributes.packagingType)],
      ['Compliance', asString(attributes.complianceType)],
      ['QC Standard', asString(attributes.qcStandard)],
      ['Barcode', asString(attributes.barcodeGtin)],
    ];

    for (const [label, value] of specificationFields) {
      if (value) {
        specifications[label] = value;
      }
    }

    const productData: ProductData = {
      id,
      shopId,
      sellerId,
      sellerUserId,
      name: productName,
      slug: slugify(`${productName}-${id.slice(-6)}`, 'product'),
      brand: asString(attributes.manufacturerBrand, shop?.name ?? 'Marketplace Seller'),
      category,
      subCategory,
      description: asString(productDoc.description, `${productName} listing`),
      media: {
        thumbnail,
        images: imageList.length > 0 ? imageList : [thumbnail],
      },
      pricing: {
        currency,
        price: roundPrice(basePrice),
        discountPrice,
        discountPercent,
      },
      stock: {
        inStock: quantity > 0,
        quantity,
        sku: asString(attributes.sku, `SKU-${id.slice(-6)}`),
      },
      rating: seededFloat(`${id}:rating`, 4.1, 4.9),
      reviewsCount: seededInt(`${id}:reviews`, 8, 980),
      soldCount: seededInt(`${id}:sold`, 15, 5_500),
      shipping: {
        freeShipping: seededInt(`${id}:free-shipping`, 0, 1) === 1,
        estimatedDays: `${seededInt(`${id}:shipping-min`, 2, 4)}-${seededInt(`${id}:shipping-max`, 5, 9)}`,
      },
      warranty: 'Standard seller warranty',
      tags: Array.from(new Set([category, subCategory, asString(attributes.productCategory)]))
        .filter((tag) => tag.length > 0)
        .slice(0, 6),
      status: asString(productDoc.status, 'active'),
      createdAt,
      updatedAt,
    };

    if (variants.length > 0) {
      productData.variants = variants;
    }

    if (Object.keys(specifications).length > 0) {
      productData.specifications = specifications;
    }

    products.push(productData);
  }

  const services: ServiceData[] = [];

  for (const serviceDoc of activeServiceDocs) {
    const id = asString(serviceDoc.service_id);
    const providerId = asString(serviceDoc.shopId);

    if (!id || !providerId) {
      continue;
    }

    const attributes = asRecord(serviceDoc.attributes);
    const serviceName = asString(serviceDoc.serviceName, `Service ${id.slice(-6)}`);
    const category = normalizeCategory(asString(serviceDoc.category, 'professional_service'));
    const subCategory = normalizeCategory(asString(serviceDoc.subcategory, category));
    const imageList = asImageArray(serviceDoc.images);
    const provider = providers.find((entry) => entry.id === providerId);
    const thumbnail = imageList[0] ?? provider?.media.logoImage ?? FALLBACK_THUMBNAIL_IMAGE;
    const basePrice = Math.max(0, asNumber(serviceDoc.price, asNumber(attributes.basePrice, 0)));
    const pricingType = asString(attributes.pricingType, asString(attributes.priceType, 'fixed')).toLowerCase();
    const normalizedPricingType = pricingType.includes('hour') ? 'hourly' : 'fixed';
    const hourlyRate =
      normalizedPricingType === 'hourly'
        ? Math.max(1, asNumber(attributes.hourlyRate, basePrice || 1))
        : Math.max(1, asNumber(attributes.hourlyRate, Math.max(1, Math.round(basePrice / 2))));
    const inspectionFee = Math.max(0, asNumber(attributes.inspectionFee, 0));
    const discountPercent = Math.max(0, Math.min(70, asNumber(attributes.discountPercent, 0)));
    const availability = asRecord(attributes.availability);
    const days = asStringArray(availability.days);
    const timeSlots = asStringArray(availability.timeSlots);
    const estimatedMinutes = Math.max(30, Math.round(asNumber(attributes.durationMinutes, asNumber(attributes.estimatedMinutes, 60))));
    const maxMinutes = Math.max(estimatedMinutes, Math.round(asNumber(attributes.maxDurationMinutes, estimatedMinutes + 60)));
    const location = serviceDoc.location;
    const locationList = typeof location === 'string' ? [location] : asStringArray(location);
    const serviceAreas = locationList.length > 0 ? locationList : asStringArray(attributes.serviceAreas);
    const sellerId = sellerIdByShopId.get(providerId) ?? '';
    const sellerUserId = sellerUserIdByShopId.get(providerId) ?? '';
    const createdAt = toIsoDate(serviceDoc.createdAt, now);
    const updatedAt = toIsoDate(serviceDoc.updatedAt, now);

    const pricing: ServiceData['pricing'] = {
      type: normalizedPricingType,
      currency: asString(attributes.currency, 'USD').toUpperCase(),
      basePrice,
      hourlyRate,
      inspectionFee,
    };

    if (discountPercent > 0) {
      pricing.discountPercent = roundPrice(discountPercent);
    }

    services.push({
      id,
      providerId,
      sellerId,
      sellerUserId,
      name: serviceName,
      slug: slugify(`${serviceName}-${id.slice(-6)}`, 'service'),
      category,
      subCategory,
      description: asString(serviceDoc.description, `${serviceName} service listing`),
      media: {
        thumbnail,
        images: imageList.length > 0 ? imageList : [thumbnail],
      },
      pricing,
      duration: {
        estimatedMinutes,
        maxMinutes,
      },
      availability: {
        days: days.length > 0 ? days : DEFAULT_SERVICE_DAYS,
        timeSlots: timeSlots.length > 0 ? timeSlots : DEFAULT_SERVICE_SLOTS,
        emergencyAvailable: asBoolean(availability.emergencyAvailable, false),
      },
      serviceAreas: serviceAreas.length > 0 ? serviceAreas : ['remote'],
      features: asStringArray(attributes.features),
      requirements: asStringArray(attributes.requirements),
      process: asStringArray(attributes.process),
      rating: seededFloat(`${id}:rating`, 4.0, 4.9),
      reviewsCount: seededInt(`${id}:reviews`, 6, 860),
      bookingCount: seededInt(`${id}:bookings`, 20, 4_800),
      tags: Array.from(new Set([category, subCategory, ...asStringArray(attributes.tags)]))
        .filter((tag) => tag.length > 0)
        .slice(0, 8),
      status: asString(serviceDoc.status, 'active'),
      createdAt,
      updatedAt,
    });
  }

  return {
    shops,
    products,
    services,
    providers,
  };
}

async function getSnapshot(forceRefresh = false): Promise<MarketplaceSnapshot> {
  const cacheIsFresh =
    !forceRefresh &&
    marketplaceSnapshotCache &&
    Date.now() - marketplaceSnapshotCache.cachedAt < SNAPSHOT_CACHE_TTL_MS;

  if (cacheIsFresh && marketplaceSnapshotCache) {
    return marketplaceSnapshotCache.snapshot;
  }

  try {
    const snapshot = await buildMarketplaceSnapshot();
    marketplaceSnapshotCache = {
      snapshot,
      cachedAt: Date.now(),
    };

    return snapshot;
  } catch (error) {
    if (marketplaceSnapshotCache) {
      return marketplaceSnapshotCache.snapshot;
    }

    throw error;
  }
}

export const marketplaceService = {
  async getShops(): Promise<ShopData[]> {
    const snapshot = await getSnapshot();
    return snapshot.shops;
  },

  async getProducts(): Promise<ProductData[]> {
    const snapshot = await getSnapshot();
    return snapshot.products;
  },

  async getProductById(idOrSlug: string): Promise<ProductData | null> {
    const snapshot = await getSnapshot();
    const target = idOrSlug.trim().toLowerCase();

    if (!target) {
      return null;
    }

    return (
      snapshot.products.find(
        (product) =>
          product.id.toLowerCase() === target || product.slug.toLowerCase() === target,
      ) ?? null
    );
  },

  async getServices(): Promise<ServiceData[]> {
    const snapshot = await getSnapshot();
    return snapshot.services;
  },

  async getProviders(): Promise<ServiceProviderData[]> {
    const snapshot = await getSnapshot();
    return snapshot.providers;
  },
};
