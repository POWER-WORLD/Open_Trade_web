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
  active: 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400',
  inactive: 'border-rose-500/20 bg-rose-500/10 text-rose-400',
  suspended: 'border-amber-500/20 bg-amber-500/10 text-amber-400',
  archived: 'border-slate-500/20 bg-slate-500/10 text-slate-300',
  draft: 'border-slate-500/20 bg-slate-500/10 text-slate-300',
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

function getBannerSource(item: MarketplaceRecord) {
  return item?.shop_banner_url || item?.provider_banner_url || item?.media?.bannerImage || item?.coverBannerImageUrl || '';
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

function getDescription(item: MarketplaceRecord) {
  return toText(item.shop_description || item.provider_description || item.description || item.shopDescription || item.tagline, '');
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
    <div className="space-y-4 sm:space-y-6 animate-fade-in opacity-0">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">{meta.title}</h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-400">{meta.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div className="relative w-full sm:w-auto">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder={`Search ${scope}...`}
              className="w-full sm:w-64 rounded-xl border border-slate-700/50 bg-[#1e293b]/80 backdrop-blur-md py-2 pl-9 pr-4 text-[13px] sm:text-sm text-slate-200 transition-all focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 placeholder:text-slate-500 shadow-sm"
            />
          </div>
          <button
            type="button"
            onClick={() => setReloadToken((value) => value + 1)}
            className="flex flex-1 sm:flex-none items-center justify-center gap-1.5 sm:gap-2 rounded-xl border border-slate-700/50 bg-[#1e293b]/80 backdrop-blur-md px-3 sm:px-4 py-2 text-[13px] sm:text-sm font-medium text-slate-300 transition-all hover:bg-slate-800 hover:text-white hover:border-slate-600 shadow-sm"
          >
            <RefreshCw className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => setSearchTerm('')}
            className="flex flex-1 sm:flex-none items-center justify-center gap-1.5 sm:gap-2 rounded-xl border border-slate-700/50 bg-[#1e293b]/80 backdrop-blur-md px-3 sm:px-4 py-2 text-[13px] sm:text-sm font-medium text-slate-300 transition-all hover:bg-slate-800 hover:text-white hover:border-slate-600 shadow-sm"
          >
            <Filter className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            Clear
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {[
          { label: 'Total', value: items.length.toLocaleString(), gradient: 'from-blue-500/10 to-transparent' },
          { label: 'Visible', value: visibleItems.length.toLocaleString(), gradient: 'from-indigo-500/10 to-transparent' },
          { label: 'Source', value: `server2 /api/${meta.endpoint}`, gradient: 'from-emerald-500/10 to-transparent', isText: true },
          { label: 'Mode', value: 'Buyer API mirror', gradient: 'from-purple-500/10 to-transparent', isText: true },
        ].map((stat, i) => (
          <div key={i} className="bg-[#1e293b]/80 backdrop-blur-xl p-4 sm:p-5 rounded-2xl border border-slate-700/50 shadow-lg relative overflow-hidden group hover:border-slate-600 transition-all hover:-translate-y-0.5">
            <div className={`absolute inset-0 bg-gradient-to-br ${stat.gradient} opacity-0 group-hover:opacity-100 transition-opacity duration-500`} />
            <div className="relative z-10">
              <p className="text-[10px] sm:text-xs uppercase tracking-wider font-semibold text-slate-500">{stat.label}</p>
              <p className={`mt-1 sm:mt-1.5 font-bold text-white tracking-tight ${stat.isText ? 'text-xs sm:text-sm' : 'text-xl sm:text-2xl'}`}>{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      {error ? (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
          <div>
            <p className="font-medium">Could not load {scope}.</p>
            <p className="text-rose-200/80">{error}</p>
          </div>
        </div>
      ) : null}

      <div className="overflow-hidden rounded-2xl border border-slate-700/50 bg-[#1e293b]/80 backdrop-blur-xl shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left whitespace-nowrap sm:whitespace-normal">
            <thead>
              <tr className="border-b border-slate-700/50 bg-slate-800/30 text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-slate-400">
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
            <tbody className="divide-y divide-slate-700/50">
              {isLoading ? (
                <tr>
                  <td className="px-6 py-10 text-center text-sm text-slate-400" colSpan={8}>
                    <div className="flex items-center justify-center gap-2">
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      Loading {scope}...
                    </div>
                  </td>
                </tr>
              ) : visibleItems.length > 0 ? (
                visibleItems.map((item) => {
                  const isShop = scope === 'shops';
                  const displayName = getRecordName(item);
                  const sellerName = getSellerName(item);
                  const initials = displayName.charAt(0).toUpperCase() || 'S';
                  const categories = getCategories(item);
                  const subcategories = getSubcategories(item);
                  const stats = getSummaryBits(item, scope);
                  const contactEmail = getContactEmail(item);
                  const contactPhone = getContactPhone(item);
                  const createdAt = getCreatedAt(item);
                  const statusClass = getStatusClass(item.status);
                  const verification = Boolean(item.isVerified || item.verificationLevel || item.emailVerified || item.phoneVerified);
                  const imageSource = getImageSource(item);
                  const bannerSource = getBannerSource(item);

                  return (
                    <tr key={`${scope}-${getRecordId(item)}`} className="transition-colors hover:bg-slate-800/30 group">
                      {isShop ? (
                        <>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-emerald-500/80 to-cyan-500/80 font-bold text-white shadow-sm ring-1 ring-white/10">
                                {imageSource ? (
                                  <img src={imageSource} alt={displayName} className="h-full w-full object-cover" />
                                ) : (
                                  <Store className="h-4 w-4" />
                                )}
                              </div>
                              <div className="min-w-0 max-w-[150px] sm:max-w-[200px]">
                                <p className="truncate text-[13px] font-semibold text-slate-200">{displayName}</p>
                                <p className="truncate text-[11px] text-slate-500">{toText(item.tagline || item.description, 'Shop listing')}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <div className="min-w-0 max-w-[120px] sm:max-w-[150px]">
                              <p className="truncate text-[13px] font-medium text-slate-300">{sellerName}</p>
                              <p className="text-[11px] text-slate-500">{getSellerTypeLabel(item)}</p>
                            </div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-[12px] sm:text-[13px] text-slate-300">
                            <div className="truncate max-w-[150px]">{summarizeList(categories)}</div>
                            <div className="mt-0.5 text-[11px] text-slate-500 truncate max-w-[150px]">{summarizeList(subcategories)}</div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <div className="flex flex-wrap gap-1.5 max-w-[180px]">
                              {stats.map((stat) => (
                                <span key={stat.label} className="inline-flex items-center rounded-md border border-slate-700/50 bg-slate-800/50 px-2 py-0.5 text-[10px] text-slate-300">
                                  <span className="text-slate-500 mr-1">{stat.label}:</span> {stat.value}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${statusClass}`}>
                              {toText(item.status, 'active')}
                            </span>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <div className="truncate max-w-[140px] text-[12px] sm:text-[13px] text-slate-300">{contactEmail}</div>
                            <div className="mt-0.5 text-[11px] text-slate-500">{contactPhone}</div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-[11px] sm:text-[12px] text-slate-400 whitespace-nowrap">
                            {normalizeDate(createdAt)}
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-right">
                            <div className="flex items-center justify-end gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button type="button" className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-indigo-500/20 hover:text-indigo-400">
                                <Edit className="h-4 w-4" />
                              </button>
                              <button type="button" className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-500/20 hover:text-rose-400">
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-violet-500/80 to-fuchsia-500/80 font-bold text-white shadow-sm ring-1 ring-white/10">
                                {imageSource ? (
                                  <img src={imageSource} alt={displayName} className="h-full w-full object-cover" />
                                ) : (
                                  <UserCog className="h-4 w-4" />
                                )}
                              </div>
                              <div className="min-w-0 max-w-[150px] sm:max-w-[200px]">
                                <p className="truncate text-[13px] font-semibold text-slate-200">{displayName}</p>
                                <p className="truncate text-[11px] text-slate-500">{toText(item.tagline || item.description, 'Service provider profile')}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <div className="min-w-0 max-w-[120px] sm:max-w-[150px]">
                              <p className="truncate text-[13px] font-medium text-slate-300">{sellerName}</p>
                              <p className="text-[11px] text-slate-500">{getSellerTypeLabel(item)}</p>
                            </div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-[12px] sm:text-[13px] text-slate-300">
                            <div className="truncate max-w-[150px]">{summarizeList(categories)}</div>
                            <div className="mt-0.5 text-[11px] text-slate-500 truncate max-w-[150px]">{summarizeList(subcategories)}</div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <div className="flex flex-wrap gap-1.5 max-w-[180px]">
                              {stats.map((stat) => (
                                <span key={stat.label} className="inline-flex items-center rounded-md border border-slate-700/50 bg-slate-800/50 px-2 py-0.5 text-[10px] text-slate-300">
                                  <span className="text-slate-500 mr-1">{stat.label}:</span> {stat.value}
                                </span>
                              ))}
                            </div>
                            <div className="mt-1.5 text-[10px] text-slate-500">{item.serviceAreas?.length ? `Areas: ${summarizeList(toArray(item.serviceAreas))}` : item.pricing?.pricingType || 'Service provider'}</div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${verification ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400' : 'border-amber-500/20 bg-amber-500/10 text-amber-400'}`}>
                              {verification ? <CheckCircle className="mr-1 h-3 w-3" /> : <XCircle className="mr-1 h-3 w-3" />}
                              {toText(item.verificationLevel, verification ? 'Verified' : 'Pending')}
                            </span>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <div className="truncate max-w-[140px] text-[12px] sm:text-[13px] text-slate-300">{contactEmail}</div>
                            <div className="mt-0.5 text-[11px] text-slate-500">{contactPhone}</div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-[11px] sm:text-[12px] text-slate-400 whitespace-nowrap">
                            {normalizeDate(createdAt)}
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-right">
                            <div className="flex items-center justify-end gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button type="button" className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-indigo-500/20 hover:text-indigo-400">
                                <Edit className="h-4 w-4" />
                              </button>
                              <button type="button" className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-500/20 hover:text-rose-400">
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
                  <td className="px-6 py-10 text-center text-sm text-slate-400" colSpan={8}>
                    No {scope} found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-t border-slate-700/50 bg-slate-800/30 px-4 sm:px-6 py-3 sm:py-4 gap-2">
          <p className="text-[11px] sm:text-xs font-medium text-slate-400">
            Showing <span className="text-white">{visibleItems.length}</span> of <span className="text-white">{items.length}</span> {scope}
          </p>
          <p className="text-[10px] sm:text-[11px] text-slate-500">
            {scope === 'shops'
              ? 'Live shop records from buyer2 marketplace API'
              : 'Live provider records from buyer2 marketplace API'}
          </p>
        </div>
      </div>
    </div>
  );
}
