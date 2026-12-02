"use client";

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { AlertCircle, CheckCircle, Eye, Filter, RefreshCw, Search, Store, UserCog, XCircle } from 'lucide-react';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Skeleton } from '@/components/ui/LoadingSkeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { PaginationBar } from '@/components/ui/PaginationBar';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { adminFetchJson, buildAdminQueryUrl, extractPaginatedList } from '@/lib/adminClient';
import { buildCloudinaryUrl } from '@/services/cloudinary';
import { resolveImageSource } from '@/utils/imageSource';

type MarketplaceScope = 'shops' | 'providers';

interface MarketplaceStats {
  productsCount?: number | string;
  servicesCount?: number | string;
  bookingsCount?: number | string;
}

interface MarketplaceRecord {
  shop_id?: string;
  shop_name?: string;
  shop_logo_url?: unknown;
  shop_status?: string;
  shop_type?: string;
  shop_description?: string;
  shop_created_at?: string;
  provider_id?: string;
  provider_name?: string;
  provider_logo_url?: unknown;
  provider_status?: string;
  provider_email?: string;
  provider_phone_number?: string;
  provider_created_at?: string;
  seller_id?: string;
  user_id?: string;
  seller_full_name?: string;
  seller_email?: string;
  seller_phone_number?: string;
  seller_type_label?: string;
  seller_space_categories?: unknown;
  seller_space_subcategories?: unknown;
  tagline?: string;
  description?: string;
  status?: string;
  rating?: number | string;
  reviewsCount?: number | string;
  followersCount?: number | string;
  wishlistCount?: number | string;
  productsCount?: number | string;
  servicesCount?: number | string;
  bookingCount?: number | string;
  stats?: MarketplaceStats;
  isVerified?: boolean;
  verificationLevel?: string;
  emailVerified?: boolean;
  phoneVerified?: boolean;
  serviceAreas?: unknown;
  pricing?: { pricingType?: string };
}

const PAGE_SIZE = 25;

const SCOPE_META: Record<MarketplaceScope, { title: string; subtitle: string; endpoint: string }> = {
  shops: {
    title: 'Shops',
    subtitle: 'Marketplace storefronts from the same API the buyer frontend uses.',
    endpoint: 'shops',
  },
  providers: {
    title: 'Service Providers',
    subtitle: 'Marketplace service providers from the same API the buyer frontend uses.',
    endpoint: 'providers',
  },
};

const STATUS_CLASSES: Record<string, string> = {
  active: 'border-zinc-900 bg-zinc-900 text-white',
  inactive: 'border-zinc-200 bg-zinc-100 text-zinc-600',
  suspended: 'border-zinc-300 bg-zinc-200 text-zinc-900 font-semibold',
  archived: 'border-zinc-200 bg-zinc-50 text-zinc-500',
  draft: 'border-zinc-200 bg-zinc-50 text-zinc-500',
};

function toArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.map((item) => String(item || '').trim()).filter(Boolean);
}

function toText(value: unknown, fallback = 'Unknown') {
  const text = String(value ?? '').trim();
  return text.length > 0 ? text : fallback;
}

function normalizeDate(value?: string) {
  if (!value) {
    return 'Unknown';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString();
}

function getSellerTypeLabel(item: MarketplaceRecord) {
  return toText(item.seller_type_label, 'Goods seller');
}

function summarizeList(values?: string[]) {
  if (!Array.isArray(values) || values.length === 0) {
    return 'None';
  }

  return values.slice(0, 2).join(', ') + (values.length > 2 ? ` +${values.length - 2}` : '');
}

function getStatusClass(status?: string) {
  if (!status) {
    return STATUS_CLASSES.active;
  }

  return STATUS_CLASSES[String(status).toLowerCase()] || STATUS_CLASSES.active;
}

function getThumbnailUrl(item: MarketplaceRecord) {
  const rawImage = resolveImageSource(item.shop_logo_url || item.provider_logo_url);
  if (!rawImage) return '';
  return buildCloudinaryUrl(rawImage, {
    width: 72,
    height: 72,
    crop: 'fill',
    format: 'auto',
    quality: 'auto',
  });
}

function getRecordId(item: MarketplaceRecord) {
  return toText(item.shop_id || item.provider_id, 'n/a');
}

function getRecordName(item: MarketplaceRecord) {
  return toText(item.shop_name || item.provider_name, 'Unnamed');
}

function getSellerName(item: MarketplaceRecord) {
  return toText(item.seller_full_name || item.seller_id, 'Unknown seller');
}

function getCategories(item: MarketplaceRecord) {
  return toArray(item.seller_space_categories);
}

function getSubcategories(item: MarketplaceRecord) {
  return toArray(item.seller_space_subcategories);
}

function getContactEmail(item: MarketplaceRecord) {
  return toText(item.seller_email || item.provider_email, 'Unknown');
}

function getContactPhone(item: MarketplaceRecord) {
  return toText(item.seller_phone_number || item.provider_phone_number, 'Unknown');
}

function getCreatedAt(item: MarketplaceRecord) {
  return item.shop_created_at || item.provider_created_at;
}

function getRating(item: MarketplaceRecord) {
  return Number(item.rating || 0);
}

function getReviewsCount(item: MarketplaceRecord) {
  return Number(item.reviewsCount || 0);
}

function getFollowersCount(item: MarketplaceRecord) {
  return Number(item.followersCount || item.wishlistCount || 0);
}

function getShopStats(item: MarketplaceRecord) {
  const stats = item.stats || {};

  return [
    { label: 'Rating', value: getRating(item).toFixed(1) },
    { label: 'Reviews', value: getReviewsCount(item).toLocaleString() },
    { label: 'Products', value: Number(stats.productsCount || item.productsCount || 0).toLocaleString() },
    { label: 'Followers', value: getFollowersCount(item).toLocaleString() },
  ];
}

function getProviderStats(item: MarketplaceRecord) {
  const stats = item.stats || {};

  return [
    { label: 'Rating', value: getRating(item).toFixed(1) },
    { label: 'Reviews', value: getReviewsCount(item).toLocaleString() },
    { label: 'Services', value: Number(stats.servicesCount || item.servicesCount || 0).toLocaleString() },
    { label: 'Bookings', value: Number(item.bookingCount || stats.bookingsCount || 0).toLocaleString() },
  ];
}

function getSummaryBits(item: MarketplaceRecord, scope: MarketplaceScope) {
  if (scope === 'shops') {
    return getShopStats(item);
  }

  return getProviderStats(item);
}

export function AdminMarketplacePage({ scope }: { scope: MarketplaceScope }) {
  const router = useRouter();
  const meta = SCOPE_META[scope];
  const [items, setItems] = useState<MarketplaceRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebouncedValue(searchTerm, 300);
  const [page, setPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isServerPaginated, setIsServerPaginated] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    const loadItems = async () => {
      setIsLoading(true);
      setError('');

      try {
        const url = buildAdminQueryUrl(`/api/admin/${meta.endpoint}`, {
          page,
          limit: PAGE_SIZE,
          search: debouncedSearch,
        });

        const payload = await adminFetchJson<unknown>(url, {
          signal: controller.signal,
          bypassCache: reloadToken > 0,
        });

        if (controller.signal.aborted) return;

        const parsed = extractPaginatedList<MarketplaceRecord>(
          payload,
          ['users', 'items', meta.endpoint],
          page,
          PAGE_SIZE
        );

        setItems(parsed.items);
        setTotalItems(parsed.total);
        setTotalPages(parsed.totalPages);
        setIsServerPaginated(parsed.isPaginated);
      } catch (requestError: unknown) {
        if (controller.signal.aborted) return;
        setItems([]);
        setTotalItems(0);
        setTotalPages(1);
        setError(requestError instanceof Error ? requestError.message : `Unable to load ${meta.title.toLowerCase()}.`);
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    void loadItems();
    return () => controller.abort();
  }, [meta.endpoint, meta.title, page, debouncedSearch, reloadToken]);

  const filteredItems = useMemo(() => {
    if (isServerPaginated) {
      return items;
    }

    const normalizedSearch = debouncedSearch.trim().toLowerCase();
    if (!normalizedSearch) {
      return items;
    }

    return items.filter((item) => {
      const searchableText = [
        getRecordName(item),
        getSellerName(item),
        getRecordId(item),
        item.shop_status,
        item.provider_status,
        item.shop_type,
        item.seller_type_label,
        item.shop_description,
        ...getCategories(item),
        ...getSubcategories(item),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return searchableText.includes(normalizedSearch);
    });
  }, [items, isServerPaginated, debouncedSearch]);

  const visibleItems = useMemo(() => {
    if (isServerPaginated) {
      return filteredItems;
    }
    const start = (page - 1) * PAGE_SIZE;
    return filteredItems.slice(start, start + PAGE_SIZE);
  }, [filteredItems, isServerPaginated, page]);

  const effectiveTotalItems = isServerPaginated ? totalItems : filteredItems.length;
  const effectiveTotalPages = isServerPaginated
    ? totalPages
    : Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));

  return (
    <div className="space-y-4 sm:space-y-6">
      <SectionHeader
        breadcrumbs={[{ label: 'Marketplace' }, { label: meta.title }]}
        title={meta.title}
        subtitle={meta.subtitle}
        badge={
          <span className="rounded-full bg-zinc-100 border border-zinc-200 px-2.5 py-0.5 text-xs font-semibold text-zinc-700">
            {effectiveTotalItems.toLocaleString()} records
          </span>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <div className="relative w-full sm:w-auto">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(event) => {
                  setSearchTerm(event.target.value);
                  setPage(1);
                }}
                placeholder={`Search ${scope}...`}
                className="w-full sm:w-64 rounded-lg border border-zinc-200 bg-white py-2 pl-9 pr-4 text-xs sm:text-sm text-zinc-900 shadow-xs transition-all focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900 placeholder:text-zinc-400"
              />
            </div>
            <button
              type="button"
              onClick={() => setReloadToken((value) => value + 1)}
              disabled={isLoading}
              className="flex flex-1 sm:flex-none items-center justify-center gap-1.5 sm:gap-2 rounded-lg border border-zinc-200 bg-white px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-zinc-700 shadow-xs transition-colors hover:bg-zinc-50 hover:text-zinc-900 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setPage(1);
              }}
              className="flex flex-1 sm:flex-none items-center justify-center gap-1.5 sm:gap-2 rounded-lg border border-zinc-200 bg-white px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-zinc-700 shadow-xs transition-colors hover:bg-zinc-50 hover:text-zinc-900 cursor-pointer"
            >
              <Filter className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              Clear
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {[
          { label: 'Total', value: effectiveTotalItems.toLocaleString() },
          { label: 'Visible', value: visibleItems.length.toLocaleString() },
          { label: 'Source', value: `server2 /api/${meta.endpoint}`, isText: true },
          { label: 'Mode', value: 'Buyer API mirror', isText: true },
        ].map((stat, i) => (
          <div key={i} className="bg-white p-4 sm:p-5 rounded-xl border border-zinc-200 shadow-sm">
            <p className="text-[10px] sm:text-xs uppercase tracking-wider font-semibold text-zinc-500">{stat.label}</p>
            <p className={`mt-1 sm:mt-1.5 font-bold text-zinc-900 tracking-tight ${stat.isText ? 'text-xs sm:text-sm' : 'text-xl sm:text-2xl'}`}>{stat.value}</p>
          </div>
        ))}
      </div>

      {error ? (
        <div className="flex items-start gap-3 rounded-xl border border-zinc-300 bg-zinc-50 px-4 py-3 text-sm text-zinc-800">
          <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-zinc-900" />
          <div>
            <p className="font-semibold text-zinc-900">Could not load {scope}.</p>
            <p className="text-zinc-600 text-xs mt-0.5">{error}</p>
          </div>
        </div>
      ) : null}

      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left whitespace-nowrap sm:whitespace-normal">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50/75 text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-zinc-500">
                {scope === 'shops' ? (
                  <>
                    <th className="px-4 sm:px-6 py-3 sm:py-4">Shop</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-4">Seller</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-4">Categories</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-4">Stats</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-4">Status</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-4">Contact</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-4">Created</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-4 text-right">Actions</th>
                  </>
                ) : (
                  <>
                    <th className="px-4 sm:px-6 py-3 sm:py-4">Provider</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-4">Seller</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-4">Categories / Areas</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-4">Stats</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-4">Verification</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-4">Contact</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-4">Created</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-4 text-right">Actions</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, rIdx) => (
                  <tr key={`skel-row-${rIdx}`} className="border-b border-zinc-100">
                    <td className="px-4 sm:px-6 py-4">
                      <div className="flex items-center gap-3">
                        <Skeleton className="h-9 w-9 rounded-lg shrink-0" />
                        <div className="space-y-1.5 flex-1">
                          <Skeleton className="h-4 w-32 rounded" />
                          <Skeleton className="h-3 w-20 rounded" />
                        </div>
                      </div>
                    </td>
                    {Array.from({ length: 6 }).map((_, cIdx) => (
                      <td key={`skel-cell-${rIdx}-${cIdx}`} className="px-4 sm:px-6 py-4">
                        <Skeleton className="h-4 w-24 rounded" />
                      </td>
                    ))}
                    <td className="px-4 sm:px-6 py-4 text-right">
                      <Skeleton className="h-7 w-7 rounded-lg ml-auto" />
                    </td>
                  </tr>
                ))
              ) : visibleItems.length > 0 ? (
                visibleItems.map((item) => {
                  const isShop = scope === 'shops';
                  const displayName = getRecordName(item);
                  const sellerName = getSellerName(item);
                  const categories = getCategories(item);
                  const subcategories = getSubcategories(item);
                  const stats = getSummaryBits(item, scope);
                  const contactEmail = getContactEmail(item);
                  const contactPhone = getContactPhone(item);
                  const createdAt = getCreatedAt(item);
                  const statusClass = getStatusClass(item.status || item.shop_status || item.provider_status);
                  const verification = Boolean(item.isVerified || item.verificationLevel || item.emailVerified || item.phoneVerified);
                  const imageSource = getThumbnailUrl(item);

                  return (
                    <tr key={`${scope}-${getRecordId(item)}`} className="transition-colors hover:bg-zinc-50/80 group">
                      {isShop ? (
                        <>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-lg bg-zinc-100 border border-zinc-200 font-bold text-zinc-700 shadow-sm shrink-0">
                                {imageSource ? (
                                  <Image
                                    src={imageSource}
                                    alt={displayName}
                                    width={36}
                                    height={36}
                                    loading="lazy"
                                    decoding="async"
                                    unoptimized
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <Store className="h-4 w-4" />
                                )}
                              </div>
                              <div className="min-w-0 max-w-[150px] sm:max-w-[200px]">
                                <p className="truncate text-xs sm:text-sm font-semibold text-zinc-900">{displayName}</p>
                                <p className="truncate text-[11px] text-zinc-500">{toText(item.tagline || item.description, 'Shop listing')}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <div className="min-w-0 max-w-[120px] sm:max-w-[150px]">
                              <p className="truncate text-xs sm:text-sm font-medium text-zinc-900">{sellerName}</p>
                              <p className="text-[11px] text-zinc-500">{getSellerTypeLabel(item)}</p>
                            </div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-xs text-zinc-700">
                            <div className="truncate max-w-[150px]">{summarizeList(categories)}</div>
                            <div className="mt-0.5 text-[11px] text-zinc-500 truncate max-w-[150px]">{summarizeList(subcategories)}</div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <div className="flex flex-wrap gap-1.5 max-w-[180px]">
                              {stats.map((stat) => (
                                <span key={stat.label} className="inline-flex items-center rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 text-[10px] text-zinc-700">
                                  <span className="text-zinc-500 mr-1">{stat.label}:</span> {stat.value}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <span className={`inline-flex items-center rounded border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${statusClass}`}>
                              {toText(item.status || item.shop_status, 'active')}
                            </span>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <div className="truncate max-w-[140px] text-xs text-zinc-800">{contactEmail}</div>
                            <div className="mt-0.5 text-[11px] text-zinc-500">{contactPhone}</div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-[11px] sm:text-xs text-zinc-500 whitespace-nowrap">
                            {normalizeDate(createdAt)}
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-right">
                            <div className="flex items-center justify-end">
                              <button
                                type="button"
                                title="View Shop Action Page"
                                aria-label="View Shop Action Page"
                                onClick={() => {
                                  const targetId = item.seller_id || item.shop_id || '';
                                  if (targetId) {
                                    router.push(`/users/${encodeURIComponent(targetId)}?type=seller`);
                                  }
                                }}
                                className="rounded-lg p-1.5 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 cursor-pointer"
                              >
                                <Eye className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-lg bg-zinc-100 border border-zinc-200 font-bold text-zinc-700 shadow-sm shrink-0">
                                {imageSource ? (
                                  <Image
                                    src={imageSource}
                                    alt={displayName}
                                    width={36}
                                    height={36}
                                    loading="lazy"
                                    decoding="async"
                                    unoptimized
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <UserCog className="h-4 w-4" />
                                )}
                              </div>
                              <div className="min-w-0 max-w-[150px] sm:max-w-[200px]">
                                <p className="truncate text-xs sm:text-sm font-semibold text-zinc-900">{displayName}</p>
                                <p className="truncate text-[11px] text-zinc-500">{toText(item.tagline || item.description, 'Service provider profile')}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <div className="min-w-0 max-w-[120px] sm:max-w-[150px]">
                              <p className="truncate text-xs sm:text-sm font-medium text-zinc-900">{sellerName}</p>
                              <p className="text-[11px] text-zinc-500">{getSellerTypeLabel(item)}</p>
                            </div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-xs text-zinc-700">
                            <div className="truncate max-w-[150px]">{summarizeList(categories)}</div>
                            <div className="mt-0.5 text-[11px] text-zinc-500 truncate max-w-[150px]">{summarizeList(subcategories)}</div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <div className="flex flex-wrap gap-1.5 max-w-[180px]">
                              {stats.map((stat) => (
                                <span key={stat.label} className="inline-flex items-center rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 text-[10px] text-zinc-700">
                                  <span className="text-zinc-500 mr-1">{stat.label}:</span> {stat.value}
                                </span>
                              ))}
                            </div>
                            <div className="mt-1.5 text-[10px] text-zinc-500">
                              {toArray(item.serviceAreas).length ? `Areas: ${summarizeList(toArray(item.serviceAreas))}` : item.pricing?.pricingType || 'Service provider'}
                            </div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <span className={`inline-flex items-center rounded border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${verification ? 'border-zinc-900 bg-zinc-900 text-white' : 'border-zinc-200 bg-zinc-100 text-zinc-700'}`}>
                              {verification ? <CheckCircle className="mr-1 h-3 w-3" /> : <XCircle className="mr-1 h-3 w-3" />}
                              {toText(item.verificationLevel, verification ? 'Verified' : 'Pending')}
                            </span>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <div className="truncate max-w-[140px] text-xs text-zinc-800">{contactEmail}</div>
                            <div className="mt-0.5 text-[11px] text-zinc-500">{contactPhone}</div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-[11px] sm:text-xs text-zinc-500 whitespace-nowrap">
                            {normalizeDate(createdAt)}
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-right">
                            <div className="flex items-center justify-end">
                              <button
                                type="button"
                                title="View Provider Action Page"
                                aria-label="View Provider Action Page"
                                onClick={() => {
                                  const targetId = item.provider_id || item.user_id || item.seller_id;
                                  if (targetId) {
                                    router.push(`/users/${encodeURIComponent(targetId)}`);
                                  }
                                }}
                                className="rounded-lg p-1.5 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 cursor-pointer"
                              >
                                <Eye className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </>
                      )}
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td className="p-0" colSpan={8}>
                    <EmptyState
                      icon={Store}
                      title={`No ${scope} found`}
                      description={searchTerm ? `No ${scope} match your current search query.` : `No ${scope} listings currently exist.`}
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <PaginationBar
          page={page}
          totalPages={effectiveTotalPages}
          totalItems={effectiveTotalItems}
          pageSize={PAGE_SIZE}
          currentCount={visibleItems.length}
          itemLabel={scope}
          isLoading={isLoading}
          onPageChange={setPage}
        />
      </div>
    </div>
  );
}
