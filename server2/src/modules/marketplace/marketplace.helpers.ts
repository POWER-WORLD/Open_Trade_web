import type {
  ProductData,
  ServiceData,
  ServiceProviderData,
  ShopData,
} from './marketplace.service';

export type CatalogQueryParams = {
  page?: number | undefined;
  limit?: number | undefined;
  q?: string | undefined;
  categories?: string[] | undefined;
  subcategories?: string[] | undefined;
  shop?: string | undefined;
  provider?: string | undefined;
  sort?: string | undefined;
  compact?: boolean | undefined;
};

/**
 * Normalizes single strings, comma-separated strings, JSON array strings, or arrays
 * into a deduplicated, trimmed, non-null string array.
 */
export function normalizeTaxonomyValues(
  value: unknown,
  fallback: string[] = [],
): string[] {
  const collected: string[] = [];

  const pushTokens = (input: unknown): void => {
    if (input === null || input === undefined) {
      return;
    }

    if (Array.isArray(input)) {
      for (const entry of input) {
        pushTokens(entry);
      }
      return;
    }

    if (typeof input === 'string') {
      const trimmed = input.trim();
      if (!trimmed) {
        return;
      }

      if (trimmed.startsWith('[')) {
        try {
          const parsed = JSON.parse(trimmed);
          if (Array.isArray(parsed)) {
            pushTokens(parsed);
            return;
          }
        } catch {
          // Fall through to comma splitting
        }
      }

      for (const part of trimmed.split(',')) {
        const cleanPart = part.trim();
        if (cleanPart) {
          collected.push(cleanPart);
        }
      }
      return;
    }

    const asText = String(input).trim();
    if (asText && asText !== '[object Object]') {
      collected.push(asText);
    }
  };

  pushTokens(value);

  const seen = new Set<string>();
  const unique: string[] = [];
  for (const item of collected) {
    const key = item.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(item);
    }
  }

  return unique.length > 0 ? unique : [...fallback];
}

export function parseTaxonomyQueryParam(value: unknown): string[] {
  return normalizeTaxonomyValues(value, []);
}

export type PaginatedResult<T> = {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

/**
 * Indexes raw MongoDB catalog collections into O(1) lookup Maps so catalog
 * assembly runs in O(N) linear time instead of nested O(N * M) scans.
 */
export function buildCatalogLookupMaps(params: {
  shops: any[];
  products: any[];
  inventories: any[];
  services: any[];
  policies: any[];
}) {
  const shopById = new Map<string, any>();
  for (const shop of params.shops) {
    const shopId = typeof shop.shop_id === 'string' ? shop.shop_id.trim() : '';
    const providerId = typeof shop.provider_id === 'string' ? shop.provider_id.trim() : '';
    const objectId = shop._id ? String(shop._id) : '';
    if (shopId) shopById.set(shopId, shop);
    if (providerId) shopById.set(providerId, shop);
    if (objectId && !shopById.has(objectId)) shopById.set(objectId, shop);
  }

  const inventoryByProductId = new Map<string, any>();
  for (const inv of params.inventories) {
    const pid = typeof inv.product_id === 'string' ? inv.product_id.trim() : '';
    if (pid && !inventoryByProductId.has(pid)) {
      inventoryByProductId.set(pid, inv);
    }
  }

  const policyByServiceId = new Map<string, any>();
  for (const pol of params.policies) {
    const sid = typeof pol.service_id === 'string' ? pol.service_id.trim() : '';
    if (sid && !policyByServiceId.has(sid)) {
      policyByServiceId.set(sid, pol);
    }
  }

  const productsCountByShopId = new Map<string, number>();
  for (const prod of params.products) {
    const status = String(prod.product_status || prod.status || '').toLowerCase();
    const isActive =
      status === 'active' ||
      status === 'published' ||
      status === 'approved' ||
      (!prod.product_status && !prod.status);
    if (isActive && prod.shop_id) {
      const sid = String(prod.shop_id).trim();
      productsCountByShopId.set(sid, (productsCountByShopId.get(sid) || 0) + 1);
    }
  }

  const servicesCountByProviderId = new Map<string, number>();
  for (const serv of params.services) {
    const status = String(serv.service_status || serv.status || '').toLowerCase();
    const isActive =
      status === 'active' ||
      status === 'published' ||
      status === 'approved' ||
      (!serv.service_status && !serv.status);
    const pid = String(serv.provider_id || serv.shop_id || '').trim();
    if (isActive && pid) {
      servicesCountByProviderId.set(pid, (servicesCountByProviderId.get(pid) || 0) + 1);
    }
  }

  return {
    shopById,
    inventoryByProductId,
    policyByServiceId,
    productsCountByShopId,
    servicesCountByProviderId,
  };
}

function normalizeText(value: unknown): string {
  return String(value ?? '').trim().toLowerCase();
}

function matchesSearch(fields: Array<unknown>, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return fields.some((field) => {
    if (Array.isArray(field)) {
      return field.some((item) => normalizeText(item).includes(q));
    }
    return normalizeText(field).includes(q);
  });
}

export function filterAndPaginateItems<T>(
  items: T[],
  params: CatalogQueryParams,
  accessors: {
    searchFields: (item: T) => Array<unknown>;
    categories?: (item: T) => Array<string>;
    subcategories?: (item: T) => Array<string>;
    shopId?: (item: T) => string;
    providerId?: (item: T) => string;
    price?: (item: T) => number;
    rating?: (item: T) => number;
    popular?: (item: T) => number;
    createdAt?: (item: T) => string;
  },
): PaginatedResult<T> {
  let result = items;

  if (params.q) {
    const query = params.q;
    result = result.filter((item) => matchesSearch(accessors.searchFields(item), query));
  }

  if (params.categories && params.categories.length > 0 && accessors.categories) {
    const requestedCategories = params.categories
      .map((entry) => normalizeText(entry))
      .filter((entry) => entry && entry !== 'all');
    if (requestedCategories.length > 0) {
      result = result.filter((item) => {
        const itemCategories = accessors.categories!(item).map(normalizeText);
        return requestedCategories.some((requested) => itemCategories.includes(requested));
      });
    }
  }

  if (params.subcategories && params.subcategories.length > 0 && accessors.subcategories) {
    const requestedSubcategories = params.subcategories
      .map((entry) => normalizeText(entry))
      .filter((entry) => entry && entry !== 'all');
    if (requestedSubcategories.length > 0) {
      result = result.filter((item) => {
        const itemSubcategories = accessors.subcategories!(item).map(normalizeText);
        return requestedSubcategories.some((requested) => itemSubcategories.includes(requested));
      });
    }
  }

  if (params.shop && accessors.shopId) {
    const shop = normalizeText(params.shop);
    result = result.filter((item) => normalizeText(accessors.shopId!(item)) === shop);
  }

  if (params.provider && accessors.providerId) {
    const provider = normalizeText(params.provider);
    result = result.filter((item) => normalizeText(accessors.providerId!(item)) === provider);
  }

  if (params.sort) {
    const sortKey = normalizeText(params.sort);
    const sorted = [...result];
    if (sortKey === 'price_asc' && accessors.price) {
      sorted.sort((a, b) => accessors.price!(a) - accessors.price!(b));
      result = sorted;
    } else if (sortKey === 'price_desc' && accessors.price) {
      sorted.sort((a, b) => accessors.price!(b) - accessors.price!(a));
      result = sorted;
    } else if (sortKey === 'rating' && accessors.rating) {
      sorted.sort((a, b) => accessors.rating!(b) - accessors.rating!(a));
      result = sorted;
    } else if (sortKey === 'popular' && accessors.popular) {
      sorted.sort((a, b) => accessors.popular!(b) - accessors.popular!(a));
      result = sorted;
    } else if (sortKey === 'newest' && accessors.createdAt) {
      sorted.sort(
        (a, b) =>
          new Date(accessors.createdAt!(b) || 0).getTime() -
          new Date(accessors.createdAt!(a) || 0).getTime(),
      );
      result = sorted;
    }
  }

  const total = result.length;
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(100, Math.max(1, params.limit ?? (total > 0 ? total : 24)));
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const start = (page - 1) * limit;
  const sliced = result.slice(start, start + limit);

  return {
    items: sliced,
    total,
    page,
    limit,
    totalPages,
  };
}

/**
 * Compact card projections (`?compact=1`) strip heavy unused detail blocks
 * (policies, full galleries, duplicate descriptions) while preserving every
 * canonical and display field used by storefront card components.
 */
export function toCompactShop(shop: ShopData): Partial<ShopData> {
  return {
    shop_id: shop.shop_id,
    id: shop.id,
    seller_id: shop.seller_id,
    shop_name: shop.shop_name,
    name: shop.name,
    shop_slug: shop.shop_slug,
    slug: shop.slug,
    shop_logo_url: shop.shop_logo_url,
    shop_banner_url: shop.shop_banner_url,
    seller_full_name: shop.seller_full_name,
    seller_profile_image: shop.seller_profile_image,
    shop_description: shop.shop_description,
    shop_address: shop.shop_address,
    shop_city: shop.shop_city,
    shop_state: shop.shop_state,
    shop_country: shop.shop_country,
    shop_pin_code: shop.shop_pin_code,
    shop_status: shop.shop_status,
    status: shop.status,
    shop_type: (shop as any).shop_type,
    seller_type: (shop as any).seller_type,
    distance: (shop as any).distance,
    tagline: shop.tagline,
    isVerified: shop.isVerified,
    verificationLevel: shop.verificationLevel,
    viewMode: shop.viewMode,
    media: {
      bannerImage: shop.media.bannerImage,
      logoImage: shop.media.logoImage,
      gallery: [],
    },
    rating: shop.rating,
    reviewsCount: shop.reviewsCount,
    followersCount: shop.followersCount,
    categories: normalizeTaxonomyValues(shop.categories, ['general']),
    subcategories: normalizeTaxonomyValues(shop.subcategories, []),
    tags: shop.tags,
    stats: {
      productsCount: shop.stats.productsCount,
      yearsInBusiness: shop.stats.yearsInBusiness,
      totalSales: shop.stats.totalSales,
      ordersCompleted: shop.stats.ordersCompleted,
      responseRate: shop.stats.responseRate,
      avgResponseTimeHours: shop.stats.avgResponseTimeHours,
      repeatCustomerRate: shop.stats.repeatCustomerRate,
    },
    sellerUserId: shop.sellerUserId,
    sellerId: shop.sellerId,
  } as Partial<ShopData>;
}

export function toCompactProduct(product: ProductData): Partial<ProductData> {
  return {
    product_id: product.product_id ?? product.id,
    id: product.id,
    shop_id: product.shop_id ?? product.shopId,
    shopId: product.shopId,
    seller_id: product.seller_id ?? product.sellerId,
    sellerId: product.sellerId,
    sellerUserId: product.sellerUserId,
    product_name: product.product_name ?? product.name,
    name: product.name,
    product_slug: product.product_slug ?? product.slug,
    slug: product.slug,
    brand: product.brand,
    categories: normalizeTaxonomyValues(product.categories, ['general']),
    subcategories: normalizeTaxonomyValues(product.subcategories, []),
    product_price: product.product_price ?? product.pricing.price,
    product_discount_price: product.product_discount_price ?? product.pricing.discountPrice,
    product_stock_quantity: product.product_stock_quantity ?? product.stock.quantity,
    product_status: product.product_status ?? product.status,
    status: product.status,
    product_images: product.product_images?.slice(0, 1) ?? [],
    media: {
      thumbnail: product.media.thumbnail,
      images: product.media.images.slice(0, 1),
    },
    pricing: product.pricing,
    stock: product.stock,
    rating: product.rating,
    reviewsCount: product.reviewsCount,
    soldCount: product.soldCount,
    shipping: product.shipping,
    tags: product.tags,
    createdAt: product.createdAt,
  };
}

export function toCompactService(service: ServiceData): Partial<ServiceData> {
  return {
    service_id: service.service_id ?? service.id,
    id: service.id,
    provider_id: service.provider_id ?? service.providerId,
    providerId: service.providerId,
    seller_id: service.seller_id ?? service.sellerId,
    sellerId: service.sellerId,
    sellerUserId: service.sellerUserId,
    service_name: service.service_name ?? service.name,
    name: service.name,
    slug: service.slug,
    service_description: service.service_description ?? service.description,
    description: service.description,
    service_price: service.service_price ?? service.pricing.basePrice,
    categories: normalizeTaxonomyValues(service.categories, ['general']),
    subcategories: normalizeTaxonomyValues(service.subcategories, []),
    service_status: service.service_status ?? service.status,
    status: service.status,
    service_images: service.service_images?.slice(0, 1) ?? [],
    media: {
      thumbnail: service.media.thumbnail,
      images: service.media.images.slice(0, 1),
    },
    pricing: service.pricing,
    duration: service.duration,
    serviceAreas: service.serviceAreas,
    rating: service.rating,
    reviewsCount: service.reviewsCount,
    bookingCount: service.bookingCount,
    tags: service.tags,
    createdAt: service.createdAt,
  };
}

export function toCompactProvider(provider: ServiceProviderData): Partial<ServiceProviderData> {
  return {
    provider_id: provider.provider_id,
    id: provider.id,
    seller_id: provider.seller_id,
    sellerId: provider.sellerId,
    sellerUserId: provider.sellerUserId,
    provider_name: provider.provider_name,
    name: provider.name,
    slug: provider.slug,
    provider_logo_url: provider.provider_logo_url,
    provider_banner_url: provider.provider_banner_url,
    provider_description: provider.provider_description,
    description: provider.description,
    provider_experience: provider.provider_experience,
    provider_rating: provider.provider_rating,
    rating: provider.rating,
    reviewsCount: provider.reviewsCount,
    provider_status: provider.provider_status,
    status: provider.status,
    shop_type: (provider as any).shop_type,
    seller_type: (provider as any).seller_type,
    distance: (provider as any).distance,
    responseTime: (provider as any).responseTime,
    response_time: (provider as any).response_time,
    tagline: provider.tagline,
    isVerified: provider.isVerified,
    verificationLevel: provider.verificationLevel,
    media: {
      bannerImage: provider.media.bannerImage,
      logoImage: provider.media.logoImage,
      gallery: [],
    },
    categories: normalizeTaxonomyValues(provider.categories, ['general']),
    subcategories: normalizeTaxonomyValues(provider.subcategories, []),
    tags: provider.tags,
    stats: provider.stats,
    serviceAreas: provider.serviceAreas,
  } as Partial<ServiceProviderData>;
}
