"use client";

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { AlertCircle, Eye, Filter, Package, RefreshCw, Search, Wrench } from 'lucide-react';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Skeleton } from '@/components/ui/LoadingSkeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { PaginationBar } from '@/components/ui/PaginationBar';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { adminFetchJson, buildAdminQueryUrl, extractPaginatedList } from '@/lib/adminClient';
import { buildCloudinaryUrl } from '@/services/cloudinary';
import { resolveImageSource } from '@/utils/imageSource';

type CatalogScope = 'products' | 'services';

interface CatalogPricing {
  discountPrice?: number | string;
  currency?: string;
}

interface CatalogRecord {
  product_id?: string;
  product_name?: string;
  product_description?: string;
  product_category_id?: string;
  product_subcategory_id?: string;
  product_images?: unknown[];
  product_price?: number | string;
  product_stock_quantity?: number | string;
  product_status?: string;
  product_created_at?: string;
  service_id?: string;
  service_name?: string;
  service_description?: string;
  service_category_id?: string;
  service_subcategory_id?: string;
  service_images?: unknown[];
  service_price?: number | string;
  service_duration_minutes?: number | string;
  service_days?: unknown;
  service_time_slots?: unknown;
  service_areas?: unknown;
  service_status?: string;
  service_created_at?: string;
  seller_id?: string;
  provider_id?: string;
  user_id?: string;
  shop_id?: string;
  status?: string;
  tags?: unknown;
  pricing?: CatalogPricing;
}

const PAGE_SIZE = 25;

const SCOPE_META: Record<CatalogScope, { title: string; subtitle: string; endpoint: string }> = {
  products: {
    title: 'Products',
    subtitle: 'All listed products pulled from the same marketplace collections buyer2 uses.',
    endpoint: 'products',
  },
  services: {
    title: 'Services',
    subtitle: 'All listed services pulled from the same marketplace collections buyer2 uses.',
    endpoint: 'services',
  },
};

function toArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.map((item) => String(item || '').trim()).filter(Boolean);
}

function summarizeList(values?: string[]) {
  if (!Array.isArray(values) || values.length === 0) {
    return 'None';
  }

  return values.slice(0, 2).join(', ') + (values.length > 2 ? ` +${values.length - 2}` : '');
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

function formatCurrency(value: number, currency = 'USD') {
  if (!Number.isFinite(value)) {
    return '0';
  }

  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency.toUpperCase(),
      maximumFractionDigits: value % 1 === 0 ? 0 : 2,
    }).format(value);
  } catch {
    return `${currency.toUpperCase()} ${value.toFixed(value % 1 === 0 ? 0 : 2)}`;
  }
}

function getProductId(item: CatalogRecord) {
  return toText(item.product_id, 'n/a');
}

function getProductName(item: CatalogRecord) {
  return toText(item.product_name, 'Unnamed product');
}

function getProductSeller(item: CatalogRecord) {
  return toText(item.seller_id, 'Unknown seller');
}

function getProductCategory(item: CatalogRecord) {
  return toText(item.product_category_id, 'General');
}

function getProductSubCategory(item: CatalogRecord) {
  return toText(item.product_subcategory_id, 'General');
}

function getProductImage(item: CatalogRecord) {
  return resolveImageSource(item.product_images?.[0]);
}

function getProductPrice(item: CatalogRecord) {
  const price = Number(item.product_price || 0);
  return formatCurrency(price, 'USD');
}

function getProductStock(item: CatalogRecord) {
  const quantity = Number(item.product_stock_quantity || 0);
  const soldCount = 0;
  return { quantity, soldCount };
}

function getServiceId(item: CatalogRecord) {
  return toText(item.service_id, 'n/a');
}

function getServiceName(item: CatalogRecord) {
  return toText(item.service_name, 'Unnamed service');
}

function getServiceProvider(item: CatalogRecord) {
  return toText(item.provider_id || item.seller_id, 'Unknown provider');
}

function getServiceCategory(item: CatalogRecord) {
  return toText(item.service_category_id, 'General');
}

function getServiceSubCategory(item: CatalogRecord) {
  return toText(item.service_subcategory_id, 'General');
}

function getServiceImage(item: CatalogRecord) {
  return resolveImageSource(item.service_images?.[0]);
}

function getServicePriceSummary(item: CatalogRecord) {
  const basePrice = Number(item.service_price || 0);

  return {
    type: 'Fixed',
    price: formatCurrency(basePrice, 'USD'),
    inspectionFee: 'No inspection fee',
  };
}

function getServiceAvailability(item: CatalogRecord) {
  return {
    days: toArray(item.service_days),
    timeSlots: toArray(item.service_time_slots),
    serviceAreas: toArray(item.service_areas),
  };
}

function getServiceDuration(item: CatalogRecord) {
  return Number(item.service_duration_minutes || 0);
}

function getCatalogThumbnailUrl(item: CatalogRecord, scope: CatalogScope): string {
  const rawImage = scope === 'products' ? getProductImage(item) : getServiceImage(item);
  if (!rawImage) return '';
  return buildCloudinaryUrl(rawImage, {
    width: 72,
    height: 72,
    crop: 'fill',
    format: 'auto',
    quality: 'auto',
  });
}

function getCatalogTitle(item: CatalogRecord, scope: CatalogScope) {
  return scope === 'products' ? getProductName(item) : getServiceName(item);
}

function getCatalogOwner(item: CatalogRecord, scope: CatalogScope) {
  return scope === 'products' ? getProductSeller(item) : getServiceProvider(item);
}

function getCatalogCategory(item: CatalogRecord, scope: CatalogScope) {
  return scope === 'products' ? getProductCategory(item) : getServiceCategory(item);
}

function getCatalogSubCategory(item: CatalogRecord, scope: CatalogScope) {
  return scope === 'products' ? getProductSubCategory(item) : getServiceSubCategory(item);
}

function getCatalogDescription(item: CatalogRecord) {
  return toText(item.product_description || item.service_description, '');
}

function getCatalogTags(item: CatalogRecord) {
  return toArray(item.tags);
}

function getCatalogCreatedAt(item: CatalogRecord) {
  return item.product_created_at || item.service_created_at;
}

export function AdminCatalogPage({ scope }: { scope: CatalogScope }) {
  const router = useRouter();
  const meta = SCOPE_META[scope];
  const [items, setItems] = useState<CatalogRecord[]>([]);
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

        const parsed = extractPaginatedList<CatalogRecord>(
          payload,
          [meta.endpoint, 'items', 'users'],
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
        getCatalogTitle(item, scope),
        getCatalogOwner(item, scope),
        getCatalogCategory(item, scope),
        getCatalogSubCategory(item, scope),
        getCatalogDescription(item),
        getCatalogTags(item).join(' '),
        getCatalogCreatedAt(item),
        getProductId(item),
        getServiceId(item),
        item.product_status,
        item.service_status,
        item.provider_id,
        item.shop_id,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return searchableText.includes(normalizedSearch);
    });
  }, [items, isServerPaginated, scope, debouncedSearch]);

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
    <div className="space-y-4 sm:space-y-6 animate-fade-in">
      <SectionHeader
        breadcrumbs={[{ label: 'Catalog' }, { label: meta.title }]}
        icon={scope === 'products' ? Package : Wrench}
        title={meta.title}
        subtitle={meta.subtitle}
        badge={
          <span className="rounded-full bg-zinc-100 border border-zinc-200 px-2.5 py-0.5 text-xs font-semibold text-zinc-700">
            {effectiveTotalItems.toLocaleString()} {scope}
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
                className="w-full sm:w-64 rounded-xl border border-zinc-200 bg-white py-2 pl-9 pr-4 text-[13px] sm:text-sm text-zinc-900 placeholder:text-zinc-400 transition-all focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 shadow-xs"
              />
            </div>
            <button
              type="button"
              onClick={() => setReloadToken((value) => value + 1)}
              disabled={isLoading}
              className="flex flex-1 sm:flex-none items-center justify-center gap-1.5 sm:gap-2 rounded-xl border border-zinc-200 bg-white px-3 sm:px-4 py-2 text-[13px] sm:text-sm font-medium text-zinc-700 transition-all hover:bg-zinc-100 hover:text-zinc-900 shadow-xs cursor-pointer disabled:opacity-50"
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
              className="flex flex-1 sm:flex-none items-center justify-center gap-1.5 sm:gap-2 rounded-xl border border-zinc-200 bg-white px-3 sm:px-4 py-2 text-[13px] sm:text-sm font-medium text-zinc-700 transition-all hover:bg-zinc-100 hover:text-zinc-900 shadow-xs cursor-pointer"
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
        ].map((stat, index) => (
          <div key={index} className="bg-white p-4 sm:p-5 rounded-2xl border border-zinc-200 shadow-xs relative overflow-hidden transition-all hover:border-zinc-300">
            <p className="text-[10px] sm:text-xs uppercase tracking-wider font-semibold text-zinc-400">{stat.label}</p>
            <p className={`mt-1 sm:mt-1.5 font-bold text-zinc-900 tracking-tight ${stat.isText ? 'text-xs sm:text-sm' : 'text-xl sm:text-2xl'}`}>{stat.value}</p>
          </div>
        ))}
      </div>

      {error ? (
        <div className="flex items-start gap-3 rounded-2xl border border-zinc-300 bg-zinc-100 px-4 py-3 text-sm text-zinc-900">
          <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-zinc-900" />
          <div>
            <p className="font-semibold">Could not load {scope}.</p>
            <p className="text-zinc-600">{error}</p>
          </div>
        </div>
      ) : null}

      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left whitespace-nowrap sm:whitespace-normal">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50/80 text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-zinc-600">
                {scope === 'products' ? (
                  <>
                    <th className="px-4 sm:px-6 py-3 sm:py-3.5">Product</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-3.5">Seller</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-3.5">Category</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-3.5">Pricing</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-3.5">Stock / Sold</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-3.5">Status</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-3.5">Created</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-3.5 text-right">Actions</th>
                  </>
                ) : (
                  <>
                    <th className="px-4 sm:px-6 py-3 sm:py-3.5">Service</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-3.5">Provider</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-3.5">Category</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-3.5">Pricing</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-3.5">Availability</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-3.5">Status</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-3.5">Created</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-3.5 text-right">Actions</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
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
                  const isProduct = scope === 'products';
                  const title = getCatalogTitle(item, scope);
                  const owner = getCatalogOwner(item, scope);
                  const imageSource = getCatalogThumbnailUrl(item, scope);
                  const category = getCatalogCategory(item, scope);
                  const subCategory = getCatalogSubCategory(item, scope);
                  const createdAt = getCatalogCreatedAt(item);
                  const description = getCatalogDescription(item);
                  const tags = getCatalogTags(item);
                  const status = toText(item.status || item.product_status || item.service_status, 'active');
                  const statusClass =
                    status.toLowerCase() === 'active'
                      ? 'border-zinc-900 bg-zinc-900 text-white font-medium'
                      : 'border-zinc-200 bg-zinc-100 text-zinc-700 font-normal';

                  return (
                    <tr key={`${scope}-${isProduct ? getProductId(item) : getServiceId(item)}`} className="transition-colors hover:bg-zinc-50/80 group">
                      {isProduct ? (
                        <>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl bg-zinc-100 text-zinc-800 font-bold border border-zinc-200 shrink-0">
                                {imageSource ? (
                                  <Image
                                    src={imageSource}
                                    alt={title}
                                    width={36}
                                    height={36}
                                    loading="lazy"
                                    decoding="async"
                                    unoptimized
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <Package className="h-4 w-4 text-zinc-600" />
                                )}
                              </div>
                              <div className="min-w-0 max-w-[170px] sm:max-w-[220px]">
                                <p className="truncate text-[13px] font-semibold text-zinc-900">{title}</p>
                                <p className="truncate text-[11px] text-zinc-400">{description || 'Product listing'}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <div className="min-w-0 max-w-[140px] sm:max-w-[180px]">
                              <p className="truncate text-[13px] font-medium text-zinc-800">{owner}</p>
                              <p className="text-[11px] text-zinc-400">{toText(item.seller_id || item.shop_id, 'Unknown shop')}</p>
                            </div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-[12px] sm:text-[13px] text-zinc-700">
                            <div className="truncate max-w-[150px] font-medium">{category}</div>
                            <div className="mt-0.5 text-[11px] text-zinc-400 truncate max-w-[150px]">{subCategory}</div>
                            {tags.length > 0 ? <div className="mt-1 text-[10px] text-zinc-400 truncate max-w-[150px]">{tags.slice(0, 3).join(', ')}</div> : null}
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-[12px] sm:text-[13px] text-zinc-700">
                            <div className="font-semibold text-zinc-900">{getProductPrice(item)}</div>
                            <div className="mt-0.5 text-[11px] text-zinc-400">
                              {item.pricing?.discountPrice
                                ? `Discounted: ${formatCurrency(Number(item.pricing.discountPrice), String(item.pricing?.currency ?? 'USD'))}`
                                : 'Regular'}
                            </div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-[12px] sm:text-[13px] text-zinc-700">
                            <div>Stock: {getProductStock(item).quantity.toLocaleString()}</div>
                            <div className="mt-0.5 text-[11px] text-zinc-400">Sold: {getProductStock(item).soldCount.toLocaleString()}</div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${statusClass}`}>
                              {status}
                            </span>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-[11px] sm:text-[12px] text-zinc-500 whitespace-nowrap">{normalizeDate(createdAt)}</td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-right">
                            <div className="flex items-center justify-end">
                              <button
                                type="button"
                                title="View Product Seller Action Page"
                                aria-label="View Product Seller Action Page"
                                onClick={() => {
                                  const seller_id = item.seller_id || '';
                                  if (seller_id) {
                                    router.push(`/users/${encodeURIComponent(seller_id)}?type=seller`);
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
                              <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl bg-zinc-100 text-zinc-800 font-bold border border-zinc-200 shrink-0">
                                {imageSource ? (
                                  <Image
                                    src={imageSource}
                                    alt={title}
                                    width={36}
                                    height={36}
                                    loading="lazy"
                                    decoding="async"
                                    unoptimized
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <Wrench className="h-4 w-4 text-zinc-600" />
                                )}
                              </div>
                              <div className="min-w-0 max-w-[170px] sm:max-w-[220px]">
                                <p className="truncate text-[13px] font-semibold text-zinc-900">{title}</p>
                                <p className="truncate text-[11px] text-zinc-400">{description || 'Service listing'}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <div className="min-w-0 max-w-[140px] sm:max-w-[180px]">
                              <p className="truncate text-[13px] font-medium text-zinc-800">{owner}</p>
                              <p className="text-[11px] text-zinc-400">{toText(item.provider_id || item.shop_id, 'Unknown provider')}</p>
                            </div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-[12px] sm:text-[13px] text-zinc-700">
                            <div className="truncate max-w-[150px] font-medium">{category}</div>
                            <div className="mt-0.5 text-[11px] text-zinc-400 truncate max-w-[150px]">{subCategory}</div>
                            {tags.length > 0 ? <div className="mt-1 text-[10px] text-zinc-400 truncate max-w-[150px]">{tags.slice(0, 3).join(', ')}</div> : null}
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-[12px] sm:text-[13px] text-zinc-700">
                            <div className="font-semibold text-zinc-900">{getServicePriceSummary(item).price}</div>
                            <div className="mt-0.5 text-[11px] text-zinc-400">{getServicePriceSummary(item).type} pricing</div>
                            <div className="mt-0.5 text-[11px] text-zinc-400">Inspection: {getServicePriceSummary(item).inspectionFee}</div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-[12px] sm:text-[13px] text-zinc-700">
                            <div>Duration: {getServiceDuration(item) ? `${getServiceDuration(item)} min` : 'N/A'}</div>
                            <div className="mt-0.5 text-[11px] text-zinc-400">Days: {summarizeList(getServiceAvailability(item).days)}</div>
                            <div className="mt-0.5 text-[11px] text-zinc-400">Areas: {summarizeList(getServiceAvailability(item).serviceAreas)}</div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${statusClass}`}>
                              {status}
                            </span>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-[11px] sm:text-[12px] text-zinc-500 whitespace-nowrap">{normalizeDate(createdAt)}</td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-right">
                            <div className="flex items-center justify-end">
                              <button
                                type="button"
                                title="View Service Provider Action Page"
                                aria-label="View Service Provider Action Page"
                                onClick={() => {
                                  const targetId = item.provider_id || item.user_id;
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
                      icon={scope === 'products' ? Package : Wrench}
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
