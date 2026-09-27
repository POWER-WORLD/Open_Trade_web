"use client";

import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle, Edit, Filter, RefreshCw, Search, Store, Trash2, UserCog, XCircle } from 'lucide-react';

type MarketplaceScope = 'shops' | 'providers';
type MarketplaceRecord = Record<string, any>;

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
  const raw = String(item.sellerTypeLabel || item.spaceType || item.seller?.role || item.provider?.role || '').trim();
  if (!raw) {
    return 'Seller';
  }

  return raw
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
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

function getImageSource(item: MarketplaceRecord) {
  return item?.shop_logo_url || item?.provider_logo_url || item?.media?.logoImage || item?.seller?.avatar || item?.provider?.avatar || item?.shopLogoUrl || '';
}

function getRecordId(item: MarketplaceRecord) {
  return toText(item.shop_id || item.provider_id || item.seller_id || item.id || item.shopId || item.userId || item.sellerId, 'n/a');
}

function getRecordName(item: MarketplaceRecord) {
  return toText(item.shop_name || item.provider_name || item.name || item.spaceName || item.fullName || item.title, 'Unnamed');
}

function getSellerName(item: MarketplaceRecord) {
  return toText(item.seller_full_name || item.provider_name || item.seller?.name || item.provider?.name || item.sellerName || item.fullName || item.name, 'Unknown seller');
}

function getCategories(item: MarketplaceRecord) {
  const categories = toArray(item.categories);
  if (categories.length > 0) {
    return categories;
  }

  const tags = Array.isArray(item.tags) ? item.tags.map((tag: any) => String(tag?.name || '').trim()).filter(Boolean) : [];
  return tags;
}

function getSubcategories(item: MarketplaceRecord) {
  return toArray(item.subcategories || item.serviceAreas);
}

function getContactEmail(item: MarketplaceRecord) {
  return toText(item.contact?.email || item.business?.business_email || item.businessEmail || item.email || item.sellerEmail, 'Unknown');
}

function getContactPhone(item: MarketplaceRecord) {
  return toText(item.contact?.phone || item.business?.business_phone || item.businessPhone || item.phone || item.sellerPhone, 'Unknown');
}

function getCreatedAt(item: MarketplaceRecord) {
  return item.createdAt || item.created_at || item.updatedAt || item.updated_at;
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
  const meta = SCOPE_META[scope];
  const [items, setItems] = useState<MarketplaceRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    const loadItems = async () => {
      setIsLoading(true);
      setError('');

      try {
        const response = await fetch(`/api/admin/${meta.endpoint}`, {
          cache: 'no-store',
        });

        const payload = await response.json().catch(() => null);

        if (!response.ok) {
          throw new Error(payload?.error || `Unable to load ${meta.title.toLowerCase()}.`);
        }

        setItems(Array.isArray(payload?.users) ? payload.users : []);
      } catch (requestError) {
        setItems([]);
        setError(requestError instanceof Error ? requestError.message : `Unable to load ${meta.title.toLowerCase()}.`);
      } finally {
        setIsLoading(false);
      }
    };

    void loadItems();
  }, [meta.endpoint, meta.title, reloadToken]);

  const visibleItems = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    if (!normalizedSearch) {
      return items;
    }

    return items.filter((item) => {
      const searchableText = [
        getRecordName(item),
        getSellerName(item),
        item.slug,
        item.id,
        item.shopId,
        item.sellerId,
        item.sellerUserId,
        item.providerId,
        item.status,
        item.verificationLevel,
        item.spaceType,
        item.tagline,
        item.shop_description,
        item.description,
        item.shopDescription,
        item.contact?.city,
        item.contact?.country,
        item.business?.type,
        item.business?.registration,
        item.business?.taxId,
        ...(getCategories(item)),
        ...(getSubcategories(item)),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return searchableText.includes(normalizedSearch);
    });
  }, [items, searchTerm]);

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900">{meta.title}</h2>
          <p className="mt-1 text-xs sm:text-sm text-zinc-500">{meta.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div className="relative w-full sm:w-auto">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder={`Search ${scope}...`}
              className="w-full sm:w-64 rounded-lg border border-zinc-200 bg-white py-2 pl-9 pr-4 text-xs sm:text-sm text-zinc-900 shadow-sm transition-all focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900 placeholder:text-zinc-400"
            />
          </div>
          <button
            type="button"
            onClick={() => setReloadToken((value) => value + 1)}
            className="flex flex-1 sm:flex-none items-center justify-center gap-1.5 sm:gap-2 rounded-lg border border-zinc-200 bg-white px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-zinc-700 shadow-sm transition-colors hover:bg-zinc-100 hover:text-zinc-900"
          >
            <RefreshCw className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => setSearchTerm('')}
            className="flex flex-1 sm:flex-none items-center justify-center gap-1.5 sm:gap-2 rounded-lg border border-zinc-200 bg-white px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-zinc-700 shadow-sm transition-colors hover:bg-zinc-100 hover:text-zinc-900"
          >
            <Filter className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            Clear
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {[
          { label: 'Total', value: items.length.toLocaleString() },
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
                <tr>
                  <td className="px-6 py-10 text-center text-sm text-zinc-500" colSpan={8}>
                    <div className="flex items-center justify-center gap-2">
                      <RefreshCw className="h-4 w-4 animate-spin text-zinc-700" />
                      Loading {scope}...
                    </div>
                  </td>
                </tr>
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
                  const statusClass = getStatusClass(item.status);
                  const verification = Boolean(item.isVerified || item.verificationLevel || item.emailVerified || item.phoneVerified);
                  const imageSource = getImageSource(item);

                  return (
                    <tr key={`${scope}-${getRecordId(item)}`} className="transition-colors hover:bg-zinc-50/80 group">
                      {isShop ? (
                        <>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-lg bg-zinc-100 border border-zinc-200 font-bold text-zinc-700 shadow-sm">
                                {imageSource ? (
                                  <img src={imageSource} alt={displayName} className="h-full w-full object-cover" />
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
                              {toText(item.status, 'active')}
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
                            <div className="flex items-center justify-end gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button type="button" className="rounded p-1 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-900">
                                <Edit className="h-4 w-4" />
                              </button>
                              <button type="button" className="rounded p-1 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-900">
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-lg bg-zinc-100 border border-zinc-200 font-bold text-zinc-700 shadow-sm">
                                {imageSource ? (
                                  <img src={imageSource} alt={displayName} className="h-full w-full object-cover" />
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
                            <div className="mt-1.5 text-[10px] text-zinc-500">{item.serviceAreas?.length ? `Areas: ${summarizeList(toArray(item.serviceAreas))}` : item.pricing?.pricingType || 'Service provider'}</div>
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
                            <div className="flex items-center justify-end gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button type="button" className="rounded p-1 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-900">
                                <Edit className="h-4 w-4" />
                              </button>
                              <button type="button" className="rounded p-1 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-900">
                                <Trash2 className="h-4 w-4" />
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
                  <td className="px-6 py-10 text-center text-sm text-zinc-500" colSpan={8}>
                    No {scope} found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-t border-zinc-200 bg-zinc-50/75 px-4 sm:px-6 py-3 sm:py-4 gap-2">
          <p className="text-[11px] sm:text-xs font-medium text-zinc-500">
            Showing <span className="text-zinc-900 font-semibold">{visibleItems.length}</span> of <span className="text-zinc-900 font-semibold">{items.length}</span> {scope}
          </p>
          <p className="text-[10px] sm:text-[11px] text-zinc-400">
            {scope === 'shops'
              ? 'Live shop records from buyer2 marketplace API'
              : 'Live provider records from buyer2 marketplace API'}
          </p>
        </div>
      </div>
    </div>
  );
}
