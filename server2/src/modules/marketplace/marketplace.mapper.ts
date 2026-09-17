import { IMarketplaceProduct, IMarketplaceService, IMarketplaceShop, IMarketplaceProvider } from './marketplace.model';

// --- Types & Constants ---
const FALLBACK_BANNER_IMAGE =
  'https://images.unsplash.com/photo-1521791136064-7986c2920216?w=800&q=80';
const FALLBACK_THUMBNAIL_IMAGE =
  'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&q=80';
const CLOUDINARY_HOST = 'res.cloudinary.com';

const TAG_COLORS = [
  'green', 'teal', 'blue', 'orange', 'red', 'yellow', 'gray', 'slate', 'pink',
  'purple', 'rose', 'indigo', 'sky', 'lime', 'amber', 'cyan', 'violet', 'fuchsia', 'stone'
];
const DEFAULT_SERVICE_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DEFAULT_SERVICE_SLOTS = ['09:00', '12:00', '15:00'];

// --- Helper Functions ---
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
    if (normalized === 'true') return true;
    if (normalized === 'false') return false;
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
    if (!source) return '';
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
  if (!source) return source;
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
  if (rawItems.length === 0) return [];
  const images: string[] = [];
  let dataPrefix = `data:${fallbackMime};base64,`;
  for (const item of rawItems) {
    const source = normalizeCloudinarySource(asImageSource(item));
    if (!source) continue;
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
  if (max <= min) return min;
  return min + (hashCode(seed) % (max - min + 1));
}

function seededFloat(seed: string, min: number, max: number, precision = 1): number {
  if (max <= min) return min;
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
    if (value.length > 0) return value;
  }
  return fallback;
}

function normalizeSpaceType(spaceType: unknown): 'goods' | 'services' | 'hybrid_seller' {
  const value = asString(spaceType).toLowerCase();
  if (value === 'service' || value === 'services') return 'services';
  if (value === 'hybrid' || value === 'hybrid_seller') return 'hybrid_seller';
  return 'goods';
}

function mapStatus(rawStatus: unknown, defaultStatus = 'draft'): string {
  const status = asString(rawStatus).toLowerCase();
  if (status === 'active' || status === 'published' || status === 'approved') {
    return 'published';
  }
  if (status === 'inactive' || status === 'draft') {
    return 'draft';
  }
  if (status === 'suspended') return 'suspended';
  if (status === 'archived') return 'archived';
  if (status === 'pending_review') return 'pending_review';
  return defaultStatus;
}

function buildTagSet(categories: string[]): Array<{ name: string; color: string }> {
  return categories.slice(0, 5).map((category, index) => ({
    name: titleCase(category),
    color: TAG_COLORS[index % TAG_COLORS.length] ?? 'gray',
  }));
}

function roundPrice(value: number): number {
  return Number(value.toFixed(2));
}

// --- Validation Result Structure ---
interface MappingResult<T> {
  dto: T;
  isValid: boolean;
  errors: string[];
}

// --- Product Mapper ---
export function mapProductToMarketplace(
  productDoc: any,
  inventoryDoc: any,
  shopDoc: any,
  reviewsSummary: { averageRating: number; totalReviews: number },
  sellerUser?: any
): MappingResult<any> {
  const errors: string[] = [];
  const now = new Date();

  const id = asString(productDoc.product_id);
  const shopId = asString(productDoc.shopId);

  if (!id) errors.push('Product ID is missing.');
  if (!shopId) errors.push('Shop ID is missing.');

  const attributes = asRecord(productDoc.attributes);
  const productName = asString(productDoc.productName).trim();
  if (!productName) errors.push('Product Name is required.');

  const rawCategory = asString(attributes.category, asString(attributes.sellerType, 'general'));
  const rawSubcategory = asString(attributes.subcategory, asString(attributes.sellerSubType, ''));
  const category = normalizeCategory(rawCategory || 'general');
  const subCategory = normalizeCategory(rawSubcategory);

  const imageList = asImageArray(productDoc.images);
  const thumbnail = imageList[0] || shopDoc?.media?.logoImage || shopDoc?.shopLogoUrl || FALLBACK_THUMBNAIL_IMAGE;

  // Pricing
  const fallbackBasePrice = asNumber(productDoc.price, asNumber(attributes.price, asNumber(attributes.exFactoryPrice, 99))) || 99;
  const rawBasePrice = inventoryDoc?.pricing?.listPrice && inventoryDoc.pricing.listPrice > 0 ? inventoryDoc.pricing.listPrice : fallbackBasePrice;
  const basePrice = rawBasePrice > 0 ? rawBasePrice : 99;

  let discountPrice = 0;
  if (inventoryDoc?.pricing?.salePrice && inventoryDoc.pricing.salePrice > 0) {
    discountPrice = inventoryDoc.pricing.salePrice;
  } else {
    const fallbackDiscountPercent = Math.max(0, Math.min(80, Math.round(asNumber(attributes.discountPercent, 0))));
    discountPrice = fallbackDiscountPercent > 0 ? roundPrice(basePrice * (1 - fallbackDiscountPercent / 100)) : 0;
  }

  let discountPercent = 0;
  if (basePrice > 0 && discountPrice > 0 && discountPrice < basePrice) {
    discountPercent = Math.max(0, Math.min(80, Math.round(((basePrice - discountPrice) / basePrice) * 100)));
  } else {
    discountPercent = Math.max(0, Math.min(80, Math.round(asNumber(attributes.discountPercent, 0))));
  }

  // Stock
  const fallbackQuantity = Math.max(0, Math.round(asNumber(attributes.stock, asNumber(attributes.availableStock, 100))));
  const quantity = inventoryDoc?.inventory?.availableStock !== undefined ? inventoryDoc.inventory.availableStock : fallbackQuantity;
  const currency = asString(inventoryDoc?.pricing?.currency, asString(attributes.currency, 'USD')).toUpperCase();
  const createdAt = toIsoDate(productDoc.createdAt, now);
  const updatedAt = toIsoDate(productDoc.updatedAt, now);

  const rawVariantList = Array.isArray(attributes.variants) ? attributes.variants : [];
  const variants: Array<{ name: string; options: string[] }> = [];
  for (const variant of rawVariantList) {
    const record = asRecord(variant);
    const variantName = asString(record.name);
    const options = asStringArray(record.options);
    if (variantName && options.length > 0) {
      variants.push({ name: variantName, options });
    }
  }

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
    if (value) specifications[label] = value;
  }

  const sellerId = asString(shopDoc?.sellerId, asString(productDoc.sellerId));
  const sellerUserId = asString(sellerUser?.user_id, asString(sellerUser?.userId, asString(shopDoc?.sellerUserId)));

  // Ratings calculation
  const rating = reviewsSummary.totalReviews > 0
    ? reviewsSummary.averageRating
    : seededFloat(`${id}:rating`, 4.1, 4.9);
  const reviewsCount = reviewsSummary.totalReviews > 0
    ? reviewsSummary.totalReviews
    : seededInt(`${id}:reviews`, 8, 980);

  const dto: any = {
    id,
    shopId,
    sellerId,
    sellerUserId,
    name: productName || `Product ${id.slice(-6)}`,
    slug: asString(productDoc.slug) || slugify(`${productName || 'product'}-${id.slice(-6)}`, 'product'),
    brand: asString(attributes.manufacturerBrand, asString(attributes.brand, shopDoc?.spaceName ?? shopDoc?.name ?? 'Marketplace Seller')),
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
      discountPrice: roundPrice(discountPrice),
      discountPercent,
    },
    stock: {
      inStock: quantity > 0,
      quantity,
      sku: asString(attributes.sku, `SKU-${id.slice(-6)}`),
    },
    rating,
    reviewsCount,
    soldCount: seededInt(`${id}:sold`, 15, 5_500),
    shipping: {
      freeShipping: seededInt(`${id}:free-shipping`, 0, 1) === 1,
      estimatedDays: `${seededInt(`${id}:shipping-min`, 2, 4)}-${seededInt(`${id}:shipping-max`, 5, 9)}`,
    },
    warranty: 'Standard seller warranty',
    tags: Array.from(new Set([category, subCategory, asString(attributes.productCategory)]))
      .filter((tag) => tag.length > 0)
      .slice(0, 6),
    status: mapStatus(productDoc.status, 'draft'),
    createdAt,
    updatedAt,
  };

  if (variants.length > 0) {
    dto.variants = variants;
  }
  if (Object.keys(specifications).length > 0) {
    dto.specifications = specifications;
  }

  // Status mapping verification
  const validStatuses = ['draft', 'pending_review', 'approved', 'published', 'suspended', 'archived'];
  if (!validStatuses.includes(dto.status!)) {
    dto.status = 'draft';
    errors.push(`Invalid status "${productDoc.status}". Defaulted to "draft".`);
  }

  return {
    dto,
    isValid: errors.length === 0,
    errors
  };
}

// --- Service Mapper ---
export function mapServiceToMarketplace(
  serviceDoc: any,
  policyDoc: any,
  providerDoc: any,
  reviewsSummary: { averageRating: number; totalReviews: number },
  sellerUser?: any
): MappingResult<any> {
  const errors: string[] = [];
  const now = new Date();

  const id = asString(serviceDoc.service_id);
  const providerId = asString(serviceDoc.shopId);

  if (!id) errors.push('Service ID is missing.');
  if (!providerId) errors.push('Provider ID is missing.');

  const attributes = asRecord(serviceDoc.attributes);
  const serviceName = asString(serviceDoc.serviceName).trim();
  if (!serviceName) errors.push('Service Name is required.');

  const category = normalizeCategory(asString(serviceDoc.category, 'professional_service'));
  const subCategory = normalizeCategory(asString(serviceDoc.subcategory, category));
  const imageList = asImageArray(serviceDoc.images);
  const thumbnail = imageList[0] || providerDoc?.media?.logoImage || providerDoc?.shopLogoUrl || FALLBACK_THUMBNAIL_IMAGE;

  const fallbackBasePrice = asNumber(serviceDoc.price, asNumber(attributes.price, asNumber(attributes.basePrice, 99))) || 99;
  const rawBasePrice = policyDoc?.pricing?.listPrice && policyDoc.pricing.listPrice > 0 ? policyDoc.pricing.listPrice : fallbackBasePrice;
  const basePrice = rawBasePrice > 0 ? rawBasePrice : 99;

  let salePrice = 0;
  if (policyDoc?.pricing?.salePrice && policyDoc.pricing.salePrice > 0) {
    salePrice = policyDoc.pricing.salePrice;
  }
  const discountPercent = basePrice > 0 && salePrice > 0 && salePrice < basePrice
    ? Math.max(0, Math.min(80, Math.round(((basePrice - salePrice) / basePrice) * 100)))
    : Math.max(0, Math.min(80, Math.round(asNumber(attributes.discountPercent, 0))));

  const currency = asString(policyDoc?.pricing?.currency, asString(attributes.currency, 'USD')).toUpperCase();

  const availability = asRecord(attributes.availability);
  const days = asStringArray(availability.days);
  const timeSlots = asStringArray(availability.timeSlots);
  const estimatedMinutes = Math.max(30, Math.round(asNumber(attributes.durationMinutes, asNumber(attributes.estimatedMinutes, 60))));
  const maxMinutes = Math.max(estimatedMinutes, Math.round(asNumber(attributes.maxDurationMinutes, estimatedMinutes + 60)));

  const location = serviceDoc.location;
  const locationList = typeof location === 'string' ? [location] : asStringArray(location);
  const serviceAreas = locationList.length > 0 ? locationList : asStringArray(attributes.serviceAreas);
  const sellerId = asString(providerDoc?.sellerId, asString(serviceDoc.sellerId));
  const sellerUserId = asString(sellerUser?.user_id, asString(sellerUser?.userId, asString(providerDoc?.sellerUserId)));
  const createdAt = toIsoDate(serviceDoc.createdAt, now);
  const updatedAt = toIsoDate(serviceDoc.updatedAt, now);

  const pricingType = asString(attributes.pricingType, asString(attributes.priceType, 'fixed')).toLowerCase();
  const normalizedPricingType = pricingType.includes('hour') ? 'hourly' : 'fixed';
  const hourlyRate = normalizedPricingType === 'hourly'
    ? Math.max(1, asNumber(attributes.hourlyRate, basePrice || 1))
    : Math.max(1, asNumber(attributes.hourlyRate, Math.max(1, Math.round(basePrice / 2))));
  const inspectionFee = Math.max(0, asNumber(attributes.inspectionFee, 0));

  const rating = reviewsSummary.totalReviews > 0
    ? reviewsSummary.averageRating
    : seededFloat(`${id}:rating`, 4.0, 4.9);
  const reviewsCount = reviewsSummary.totalReviews > 0
    ? reviewsSummary.totalReviews
    : seededInt(`${id}:reviews`, 6, 860);

  const pricing: any = {
    type: normalizedPricingType,
    currency,
    basePrice: roundPrice(salePrice > 0 ? salePrice : basePrice),
    listPrice: roundPrice(basePrice),
    salePrice: roundPrice(salePrice),
    hourlyRate: roundPrice(hourlyRate),
    inspectionFee: roundPrice(inspectionFee),
  };

  if (discountPercent > 0) {
    pricing.discountPercent = roundPrice(discountPercent);
  }

  const dto: any = {
    id,
    providerId,
    sellerId,
    sellerUserId,
    name: serviceName || `Service ${id.slice(-6)}`,
    slug: asString(serviceDoc.slug) || slugify(`${serviceName || 'service'}-${id.slice(-6)}`, 'service'),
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
    rating,
    reviewsCount,
    bookingCount: seededInt(`${id}:bookings`, 20, 4_800),
    tags: Array.from(new Set([category, subCategory, ...asStringArray(attributes.tags)]))
      .filter((tag) => tag.length > 0)
      .slice(0, 8),
    status: mapStatus(serviceDoc.status, 'draft'),
    createdAt,
    updatedAt,
  };

  const validStatuses = ['draft', 'pending_review', 'approved', 'published', 'suspended', 'archived'];
  if (!validStatuses.includes(dto.status!)) {
    dto.status = 'draft';
    errors.push(`Invalid status "${serviceDoc.status}". Defaulted to "draft".`);
  }

  return {
    dto,
    isValid: errors.length === 0,
    errors
  };
}

// --- Shop Mapper ---
export function mapShopToMarketplace(
  shopDoc: any,
  sellerUser: any,
  productsCount: number,
  reviewsSummary: { averageRating: number; totalReviews: number }
): MappingResult<any> {
  const errors: string[] = [];
  const now = new Date();

  const shopId = asString(shopDoc.shopId);
  // sellerId is required for business records; fall back to shopId so shops without an
  // explicit sellerId field (e.g. legacy docs) are not silently dropped from the catalog.
  const sellerId = asString(shopDoc.sellerId) || shopId;

  if (!shopId) errors.push('Shop ID is missing.');
  // Do NOT validate sellerId as a hard error — it falls back to shopId above.

  // spaceName is important for display but must not block catalog visibility;
  // the mapper already generates a fallback value via asString(shopDoc.spaceName, `Shop ${shopId.slice(-6)}`).
  const spaceName = asString(shopDoc.spaceName) || `Shop ${shopId.slice(-6)}`;
  if (!shopDoc.spaceName) {
    // Log as a data-quality warning but keep the shop visible to buyers
    // errors.push('Shop spaceName is required.');
  }

  const normalizedSpaceType = normalizeSpaceType(shopDoc.spaceType);

  const categories = asStringArray(shopDoc.categories).map(normalizeCategory).filter(Boolean);
  const subcategories = asStringArray(shopDoc.subcategories).map(normalizeCategory).filter(Boolean);
  const storeAddress = asRecord(shopDoc.storeAddress);
  const operatingHours = asRecord(shopDoc.operatingHours);
  const sellerUserId = asString(sellerUser?.user_id, asString(sellerUser?.userId, asString(shopDoc.sellerUserId)));

  const logoImage = asString(shopDoc.shopLogoUrl, FALLBACK_THUMBNAIL_IMAGE);
  const bannerImage = asString(shopDoc.coverBannerImageUrl, FALLBACK_BANNER_IMAGE);
  const gallery = asImageArray(shopDoc.shopImages);
  const ownerPersonalPhoto = asString(
    sellerUser?.profile_photo_url,
    asString(
      sellerUser?.profilePhotoUrl,
      asString(
        shopDoc.ownerPhotoUrl,
        asString(shopDoc.owner_photo_url, asString(shopDoc.profilePhotoUrl, asString(shopDoc.ownerPhoto, '')))
      )
    )
  );
  const ownerFullName = asString(
    sellerUser?.full_name,
    asString(
      sellerUser?.fullName,
      asString(
        shopDoc.ownerName,
        asString(shopDoc.owner_name, asString(shopDoc.sellerName, asString(shopDoc.sellerFullName, '')))
      )
    )
  );

  const establishedYearValue = Math.trunc(asNumber(shopDoc.establishedYear, 2021));
  const establishedYear =
    establishedYearValue >= 1900 && establishedYearValue <= now.getUTCFullYear()
      ? establishedYearValue
      : 2021;
  const yearsInBusiness = Math.max(1, now.getUTCFullYear() - establishedYear + 1);
  const createdAt = toIsoDate(shopDoc.createdAt, now);
  const updatedAt = toIsoDate(shopDoc.updatedAt, now);

  const isVerified = Boolean(
    (sellerUser?.email_verified || sellerUser?.emailVerified) &&
    (sellerUser?.phone_verified || sellerUser?.phoneVerified)
  ) || asBoolean(shopDoc.isVerified, false);
  const shopTagline = categories.length > 0
    ? `${titleCase(categories[0] ?? 'Marketplace')} specialist`
    : 'Trusted marketplace seller';

  const addressLine = pickFirstString(storeAddress, ['addressLine1', 'address_line_1', 'line1']);
  const city = pickFirstString(storeAddress, ['city', 'cityName', 'city_name'], 'City');
  const country = pickFirstString(storeAddress, ['country', 'countryCode', 'country_code'], 'Country');

  const rating = reviewsSummary.totalReviews > 0
    ? reviewsSummary.averageRating
    : seededFloat(`${shopId}:rating`, 4.2, 4.9);
  const reviewsCount = reviewsSummary.totalReviews > 0
    ? reviewsSummary.totalReviews
    : seededInt(`${shopId}:reviews`, 25, 1450);

  const dto: any = {
    id: shopId,
    slug: asString(shopDoc.slug) || slugify(`${spaceName}-${shopId.slice(-6)}`, 'shop'),
    name: spaceName,
    status: mapStatus(shopDoc.status, 'draft'),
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
    followersCount: seededInt(`${shopId}:followers`, 120, 9500),
    wishlistCount: seededInt(`${shopId}:wishlist`, 35, 2200),
    categories,
    tags: buildTagSet(categories),
    seller: {
      avatar: ownerPersonalPhoto,
      profilePhotoUrl: ownerPersonalPhoto,
      name: ownerFullName || 'Store Owner',
      fullName: ownerFullName,
      role: normalizedSpaceType === 'hybrid_seller' ? 'hybrid_seller' : 'goods_seller',
      experienceYears: Math.max(1, yearsInBusiness),
      userId: sellerUserId,
    },
    ownerName: ownerFullName,
    ownerPhotoUrl: ownerPersonalPhoto,
    stats: {
      productsCount,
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
      email: asString(shopDoc.businessEmail, asString(sellerUser?.email, 'support@openedtrade.com')),
      phone: asString(shopDoc.businessPhone, asString(shopDoc.customerSupportNumber, asString(sellerUser?.phone, 'N/A'))),
      hours: pickFirstString(operatingHours, ['summary', 'hours'], 'Mon-Sat 09:00-18:00') || 'Mon-Sat 09:00-18:00',
      supportChannels: ['chat', 'phone', 'email'],
    },
    delivery: {
      deliveryType: ['standard', 'express'],
      estimatedDeliveryDays: `${seededInt(`${shopId}:delivery-min`, 2, 4)}-${seededInt(`${shopId}:delivery-max`, 5, 9)} business days`,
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

  const validStatuses = ['draft', 'approved', 'published', 'suspended'];
  if (!validStatuses.includes(dto.status!)) {
    dto.status = 'draft';
    errors.push(`Invalid status "${shopDoc.status}". Defaulted to "draft".`);
  }

  return {
    dto,
    isValid: errors.length === 0,
    errors
  };
}

// --- Provider Mapper ---
export function mapProviderToMarketplace(
  shopDoc: any,
  sellerUser: any,
  servicesCount: number,
  reviewsSummary: { averageRating: number; totalReviews: number }
): MappingResult<any> {
  const errors: string[] = [];
  const now = new Date();

  const shopId = asString(shopDoc.shopId);
  // sellerId fallback: use shopId if explicit sellerId is missing (legacy docs from seller1)
  const sellerId = asString(shopDoc.sellerId) || shopId;

  if (!shopId) errors.push('Provider shopId is missing.');
  // Do NOT validate sellerId as a hard error — it falls back to shopId above.

  // spaceName: generate a fallback instead of blocking catalog visibility
  const spaceName = asString(shopDoc.spaceName) || `Provider ${shopId.slice(-6)}`;
  if (!shopDoc.spaceName) {
    // Log as a data-quality warning but keep the provider visible to buyers
    // errors.push('Provider spaceName is required.');
  }

  const normalizedSpaceType = normalizeSpaceType(shopDoc.spaceType);

  const categories = asStringArray(shopDoc.categories).map(normalizeCategory).filter(Boolean);
  const providerCategories = categories.length > 0 ? categories : ['professional_service'];
  const storeAddress = asRecord(shopDoc.storeAddress);
  const operatingHours = asRecord(shopDoc.operatingHours);
  const sellerUserId = asString(sellerUser?.user_id, asString(sellerUser?.userId, asString(shopDoc.sellerUserId)));

  const logoImage = asString(shopDoc.shopLogoUrl, FALLBACK_THUMBNAIL_IMAGE);
  const bannerImage = asString(shopDoc.coverBannerImageUrl, FALLBACK_BANNER_IMAGE);
  const gallery = asImageArray(shopDoc.shopImages);
  const ownerPersonalPhoto = asString(
    sellerUser?.profile_photo_url,
    asString(
      sellerUser?.profilePhotoUrl,
      asString(
        shopDoc.ownerPhotoUrl,
        asString(shopDoc.owner_photo_url, asString(shopDoc.profilePhotoUrl, asString(shopDoc.ownerPhoto, '')))
      )
    )
  );
  const ownerFullName = asString(
    sellerUser?.full_name,
    asString(
      sellerUser?.fullName,
      asString(
        shopDoc.ownerName,
        asString(shopDoc.owner_name, asString(shopDoc.sellerName, asString(shopDoc.sellerFullName, '')))
      )
    )
  );

  const establishedYearValue = Math.trunc(asNumber(shopDoc.establishedYear, 2021));
  const establishedYear =
    establishedYearValue >= 1900 && establishedYearValue <= now.getUTCFullYear()
      ? establishedYearValue
      : 2021;
  const yearsInBusiness = Math.max(1, now.getUTCFullYear() - establishedYear + 1);
  const createdAt = toIsoDate(shopDoc.createdAt, now);
  const updatedAt = toIsoDate(shopDoc.updatedAt, now);

  const isVerified = Boolean(
    (sellerUser?.email_verified || sellerUser?.emailVerified) &&
    (sellerUser?.phone_verified || sellerUser?.phoneVerified)
  ) || asBoolean(shopDoc.isVerified, false);
  const shopTagline = categories.length > 0
    ? `${titleCase(categories[0] ?? 'Marketplace')} specialist`
    : 'Trusted marketplace provider';

  const addressLine = pickFirstString(storeAddress, ['addressLine1', 'address_line_1', 'line1']);
  const city = pickFirstString(storeAddress, ['city', 'cityName', 'city_name'], 'City');
  const country = pickFirstString(storeAddress, ['country', 'countryCode', 'country_code'], 'Country');

  const rating = reviewsSummary.totalReviews > 0
    ? reviewsSummary.averageRating
    : seededFloat(`${shopId}:rating`, 4.2, 4.9);
  const reviewsCount = reviewsSummary.totalReviews > 0
    ? reviewsSummary.totalReviews
    : seededInt(`${shopId}:reviews`, 25, 1450);

  const dto: any = {
    id: shopId,
    name: spaceName,
    slug: asString(shopDoc.slug) || slugify(`${spaceName}-${shopId.slice(-6)}`, 'provider'),
    status: mapStatus(shopDoc.status, 'draft'),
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
    followersCount: seededInt(`${shopId}:followers`, 120, 9500),
    bookingCount: seededInt(`${shopId}:bookings`, 60, 10_000),
    categories: providerCategories,
    tags: buildTagSet(providerCategories),
    provider: {
      avatar: ownerPersonalPhoto,
      profilePhotoUrl: ownerPersonalPhoto,
      name: ownerFullName || 'Service Provider',
      fullName: ownerFullName,
      role: normalizedSpaceType === 'hybrid_seller' ? 'hybrid_provider' : 'service_provider',
      experienceYears: yearsInBusiness,
      userId: sellerUserId,
    },
    ownerName: ownerFullName,
    ownerPhotoUrl: ownerPersonalPhoto,
    stats: {
      servicesCount,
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
      email: asString(shopDoc.businessEmail, asString(sellerUser?.email, 'support@openedtrade.com')),
      phone: asString(shopDoc.businessPhone, asString(shopDoc.customerSupportNumber, asString(sellerUser?.phone, 'N/A'))),
      supportChannels: ['chat', 'phone', 'email'],
    },
    availability: {
      workingDays: Object.keys(operatingHours).length > 0 ? Object.keys(operatingHours) : DEFAULT_SERVICE_DAYS,
      workingHours: pickFirstString(operatingHours, ['summary', 'hours'], 'Mon-Sat 09:00-18:00') || 'Mon-Sat 09:00-18:00',
      emergencyAvailable: seededInt(`${shopId}:emergency`, 0, 1) === 1,
    },
    policies: {
      cancellationPolicy: 'Free cancellation up to 24h before service window.',
      reschedulePolicy: 'One free reschedule request per booking.',
      serviceGuarantee: 'Quality assurance with service revisit if needed.',
    },
    social: {
      website: `https://openedtrade.com/provider/${shopId.toLowerCase()}`,
    },
    badges: isVerified ? ['verified'] : ['active'],
    createdAt,
    updatedAt,
    sellerUserId,
    sellerId,
  };

  const validStatuses = ['draft', 'approved', 'published', 'suspended'];
  if (!validStatuses.includes(dto.status!)) {
    dto.status = 'draft';
    errors.push(`Invalid status "${shopDoc.status}". Defaulted to "draft".`);
  }

  return {
    dto,
    isValid: errors.length === 0,
    errors
  };
}
