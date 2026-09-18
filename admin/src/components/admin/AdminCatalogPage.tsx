"use client";

import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Edit, Filter, Package, RefreshCw, Search, Trash2, Wrench } from 'lucide-react';

type CatalogScope = 'products' | 'services';
type CatalogRecord = Record<string, any>;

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
  return toText(item.product_id || item.id || item.productId || item.slug, 'n/a');
}

function getProductName(item: CatalogRecord) {
  return toText(item.product_name || item.name || item.productName || item.title || item.product_title, 'Unnamed product');
}

function getProductSeller(item: CatalogRecord) {
  return toText(item.seller_id || item.brand || item.sellerName || item.seller?.name || item.fullName || item.sellerId, 'Unknown seller');
}

function getProductCategory(item: CatalogRecord) {
  return toText(item.product_category_id || item.category || item.attributes?.category || item.tags?.[0], 'General');
}

function getProductSubCategory(item: CatalogRecord) {
  return toText(item.product_subcategory_id || item.subCategory || item.attributes?.subcategory || item.attributes?.productCategory, 'General');
}

function getProductImage(item: CatalogRecord) {
  return item.product_images?.[0] || item.media?.thumbnail || item.media?.images?.[0] || item.images?.[0] || item.thumbnail || item.image || '';
}

function getProductPrice(item: CatalogRecord) {
  const price = Number(item.product_price ?? item.product_discount_price ?? item.pricing?.price ?? item.price ?? item.pricing?.basePrice ?? item.attributes?.price ?? 0);
  const currency = String(item.pricing?.currency ?? item.attributes?.currency ?? 'USD');
  return formatCurrency(price, currency);
}

function getProductStock(item: CatalogRecord) {
  const quantity = Number(item.inventory_available_quantity ?? item.product_stock_quantity ?? item.stock?.quantity ?? item.quantity ?? item.attributes?.inventory_available_quantity ?? item.attributes?.stock ?? item.attributes?.availableStock ?? 0);
  const soldCount = Number(item.soldCount ?? item.attributes?.soldCount ?? 0);
  return { quantity, soldCount };
}

function getProductStatus(item: CatalogRecord) {
  return toText(item.product_status || item.status, 'active');
}

function getServiceId(item: CatalogRecord) {
  return toText(item.service_id || item.id || item.serviceId || item.slug, 'n/a');
}

function getServiceName(item: CatalogRecord) {
  return toText(item.service_name || item.name || item.serviceName || item.title || item.service_title, 'Unnamed service');
}

function getServiceProvider(item: CatalogRecord) {
  return toText(item.provider_name || item.provider?.name || item.providerName || item.sellerName || item.brand || item.fullName || item.provider_id || item.providerId, 'Unknown provider');
}

function getServiceCategory(item: CatalogRecord) {
  return toText(item.service_category_id || item.category || item.attributes?.category || item.tags?.[0], 'General');
}

function getServiceSubCategory(item: CatalogRecord) {
  return toText(item.service_subcategory_id || item.subCategory || item.attributes?.subcategory || item.attributes?.serviceCategory, 'General');
}

function getServiceImage(item: CatalogRecord) {
  return item.service_images?.[0] || item.media?.thumbnail || item.media?.images?.[0] || item.images?.[0] || item.thumbnail || item.image || '';
}

function getServicePriceSummary(item: CatalogRecord) {
  const pricing = item.pricing || {};
  const type = String(pricing.type || item.attributes?.pricingType || item.attributes?.priceType || 'fixed').toLowerCase();
  const basePrice = Number(pricing.basePrice ?? item.price ?? item.attributes?.basePrice ?? 0);
  const hourlyRate = Number(pricing.hourlyRate ?? item.attributes?.hourlyRate ?? 0);
  const inspectionFee = Number(pricing.inspectionFee ?? item.attributes?.inspectionFee ?? 0);
  const currency = String(pricing.currency ?? item.attributes?.currency ?? 'USD');

  return {
    type: type.includes('hour') ? 'Hourly' : 'Fixed',
    price: formatCurrency(type.includes('hour') ? hourlyRate || basePrice : basePrice, currency),
    inspectionFee: inspectionFee > 0 ? formatCurrency(inspectionFee, currency) : 'No inspection fee',
  };
}

function getServiceAvailability(item: CatalogRecord) {
  const availability = item.availability || item.attributes?.availability || {};
  const days = toArray(availability.days || item.serviceDays || item.attributes?.days);
  const timeSlots = toArray(availability.timeSlots || item.timeSlots || item.attributes?.timeSlots);
  const serviceAreas = toArray(item.serviceAreas || item.attributes?.serviceAreas || item.location);

  return {
    days,
    timeSlots,
    serviceAreas,
  };
}

function getServiceDuration(item: CatalogRecord) {
  return Number(item.duration?.estimatedMinutes ?? item.attributes?.durationMinutes ?? item.attributes?.estimatedMinutes ?? 0);
}

function getCatalogImage(item: CatalogRecord, scope: CatalogScope) {
  return scope === 'products' ? getProductImage(item) : getServiceImage(item);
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
  return toText(item.description || item.productDescription || item.serviceDescription, '');
}

function getCatalogTags(item: CatalogRecord) {
  return toArray(item.tags);
}

function getCatalogCreatedAt(item: CatalogRecord) {
  return item.createdAt || item.created_at || item.updatedAt || item.updated_at;
}

export function AdminCatalogPage({ scope }: { scope: CatalogScope }) {
  const meta = SCOPE_META[scope];
  const [items, setItems] = useState<CatalogRecord[]>([]);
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

        setItems(Array.isArray(payload?.users) ? payload.users : Array.isArray(payload?.items) ? payload.items : Array.isArray(payload) ? payload : []);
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
        getCatalogTitle(item, scope),
        getCatalogOwner(item, scope),
        getCatalogCategory(item, scope),
        getCatalogSubCategory(item, scope),
        getCatalogDescription(item),
        getCatalogTags(item).join(' '),
        getCatalogCreatedAt(item),
        getProductId(item),
        getServiceId(item),
        item.status,
        item.sku,
        item.stock?.sku,
        item.providerId,
        item.shopId,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return searchableText.includes(normalizedSearch);
    });
  }, [items, scope, searchTerm]);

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
        ].map((stat, index) => (
          <div key={index} className="bg-[#1e293b]/80 backdrop-blur-xl p-4 sm:p-5 rounded-2xl border border-slate-700/50 shadow-lg relative overflow-hidden group hover:border-slate-600 transition-all hover:-translate-y-0.5">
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
                {scope === 'products' ? (
                  <>
                    <th className="px-4 sm:px-6 py-3 sm:py-4">Product</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-4">Seller</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-4">Category</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-4">Pricing</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-4">Stock / Sold</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-4">Status</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-4">Created</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-4 text-right">Actions</th>
                  </>
                ) : (
                  <>
                    <th className="px-4 sm:px-6 py-3 sm:py-4">Service</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-4">Provider</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-4">Category</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-4">Pricing</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-4">Availability</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-4">Status</th>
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
                  const isProduct = scope === 'products';
                  const title = getCatalogTitle(item, scope);
                  const owner = getCatalogOwner(item, scope);
                  const imageSource = getCatalogImage(item, scope);
                  const category = getCatalogCategory(item, scope);
                  const subCategory = getCatalogSubCategory(item, scope);
                  const createdAt = getCatalogCreatedAt(item);
                  const description = getCatalogDescription(item);
                  const tags = getCatalogTags(item);
                  const status = toText(item.status, 'active');
                  const statusClass = status.toLowerCase() === 'active'
                    ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400'
                    : status.toLowerCase() === 'inactive'
                      ? 'border-rose-500/20 bg-rose-500/10 text-rose-400'
                      : 'border-slate-500/20 bg-slate-500/10 text-slate-300';

                  return (
                    <tr key={`${scope}-${isProduct ? getProductId(item) : getServiceId(item)}`} className="transition-colors hover:bg-slate-800/30 group">
                      {isProduct ? (
                        <>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-amber-500/80 to-orange-500/80 font-bold text-white shadow-sm ring-1 ring-white/10">
                                {imageSource ? <img src={imageSource} alt={title} className="h-full w-full object-cover" /> : <Package className="h-4 w-4" />}
                              </div>
                              <div className="min-w-0 max-w-[170px] sm:max-w-[220px]">
                                <p className="truncate text-[13px] font-semibold text-slate-200">{title}</p>
                                <p className="truncate text-[11px] text-slate-500">{description || 'Product listing'}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <div className="min-w-0 max-w-[140px] sm:max-w-[180px]">
                              <p className="truncate text-[13px] font-medium text-slate-300">{owner}</p>
                              <p className="text-[11px] text-slate-500">{toText(item.sellerId || item.shopId, 'Unknown shop')}</p>
                            </div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-[12px] sm:text-[13px] text-slate-300">
                            <div className="truncate max-w-[150px]">{category}</div>
                            <div className="mt-0.5 text-[11px] text-slate-500 truncate max-w-[150px]">{subCategory}</div>
                            {tags.length > 0 ? <div className="mt-1 text-[10px] text-slate-500 truncate max-w-[150px]">{tags.slice(0, 3).join(', ')}</div> : null}
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-[12px] sm:text-[13px] text-slate-300">
                            <div className="font-semibold text-slate-100">{getProductPrice(item)}</div>
                            <div className="mt-0.5 text-[11px] text-slate-500">{item.pricing?.discountPrice ? `Discounted: ${formatCurrency(Number(item.pricing.discountPrice), String(item.pricing?.currency ?? 'USD'))}` : 'No discount'}</div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-[12px] sm:text-[13px] text-slate-300">
                            <div>Stock: {getProductStock(item).quantity.toLocaleString()}</div>
                            <div className="mt-0.5 text-[11px] text-slate-500">Sold: {getProductStock(item).soldCount.toLocaleString()}</div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${statusClass}`}>
                              {status}
                            </span>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-[11px] sm:text-[12px] text-slate-400 whitespace-nowrap">{normalizeDate(createdAt)}</td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-right">
                            <div className="flex items-center justify-end gap-1.5 sm:gap-2">
                              <button type="button" className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-indigo-400/10 hover:text-indigo-400">
                                <Edit className="h-4 w-4" />
                              </button>
                              <button type="button" className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-rose-400/10 hover:text-rose-400">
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
                                {imageSource ? <img src={imageSource} alt={title} className="h-full w-full object-cover" /> : <Wrench className="h-4 w-4" />}
                              </div>
                              <div className="min-w-0 max-w-[170px] sm:max-w-[220px]">
                                <p className="truncate text-[13px] font-semibold text-slate-200">{title}</p>
                                <p className="truncate text-[11px] text-slate-500">{description || 'Service listing'}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <div className="min-w-0 max-w-[140px] sm:max-w-[180px]">
                              <p className="truncate text-[13px] font-medium text-slate-300">{owner}</p>
                              <p className="text-[11px] text-slate-500">{toText(item.providerId || item.shopId, 'Unknown provider')}</p>
                            </div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-[12px] sm:text-[13px] text-slate-300">
                            <div className="truncate max-w-[150px]">{category}</div>
                            <div className="mt-0.5 text-[11px] text-slate-500 truncate max-w-[150px]">{subCategory}</div>
                            {tags.length > 0 ? <div className="mt-1 text-[10px] text-slate-500 truncate max-w-[150px]">{tags.slice(0, 3).join(', ')}</div> : null}
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-[12px] sm:text-[13px] text-slate-300">
                            <div className="font-semibold text-slate-100">{getServicePriceSummary(item).price}</div>
                            <div className="mt-0.5 text-[11px] text-slate-500">{getServicePriceSummary(item).type} pricing</div>
                            <div className="mt-0.5 text-[11px] text-slate-500">Inspection: {getServicePriceSummary(item).inspectionFee}</div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-[12px] sm:text-[13px] text-slate-300">
                            <div>Duration: {getServiceDuration(item) ? `${getServiceDuration(item)} min` : 'N/A'}</div>
                            <div className="mt-0.5 text-[11px] text-slate-500">Days: {summarizeList(getServiceAvailability(item).days)}</div>
                            <div className="mt-0.5 text-[11px] text-slate-500">Areas: {summarizeList(getServiceAvailability(item).serviceAreas)}</div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${statusClass}`}>
                              {status}
                            </span>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-[11px] sm:text-[12px] text-slate-400 whitespace-nowrap">{normalizeDate(createdAt)}</td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-right">
                            <div className="flex items-center justify-end gap-1.5 sm:gap-2">
                              <button type="button" className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-indigo-400/10 hover:text-indigo-400">
                                <Edit className="h-4 w-4" />
                              </button>
                              <button type="button" className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-rose-400/10 hover:text-rose-400">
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

        <div className="flex items-center justify-between border-t border-slate-700/50 bg-slate-800/20 px-4 sm:px-6 py-4">
          <p className="text-[11px] sm:text-xs text-slate-500">
            Showing {visibleItems.length} of {items.length} {scope}
          </p>
          <p className="text-[11px] sm:text-xs text-slate-500">
            {scope === 'products' ? 'Live product records from buyer2 marketplace collections' : 'Live service records from buyer2 marketplace collections'}
          </p>
        </div>
      </div>
    </div>
  );
}