"use client";

import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle, Edit, Filter, RefreshCw, Search, Store, Trash2, XCircle } from 'lucide-react';

type DirectoryScope = 'users' | 'buyers' | 'sellers';

export type SellerTypeKey = 'goods' | 'services' | 'hybrid_seller';

export const SELLER_TYPE_DISPLAY: Record<SellerTypeKey, string> = {
  goods: 'Goods seller',
  services: 'Services seller',
  hybrid_seller: 'Hybrid seller',
};

const SELLER_TYPE_SYNONYMS: Record<string, SellerTypeKey> = {
  goods: 'goods',
  good: 'goods',
  goods_seller: 'goods',
  product: 'goods',
  products: 'goods',
  retail: 'goods',
  services: 'services',
  service: 'services',
  services_seller: 'services',
  service_seller: 'services',
  service_provider: 'services',
  hybrid: 'hybrid_seller',
  hybrid_seller: 'hybrid_seller',
};

type DirectoryRecord = {
  // Canonical fields (SSOT)
  seller_id?: string;
  buyer_id?: string;
  delivery_id?: string;
  seller_full_name?: string;
  buyer_full_name?: string;
  seller_email?: string;
  buyer_email?: string;
  seller_phone_number?: string;
  buyer_phone_number?: string;
  shop_id?: string;
  shop_name?: string;
  shop_status?: string;
  seller_created_at?: string;
  buyer_created_at?: string;
  created_at?: string;
  joinedAt?: string;
  joiningDate?: string;
  registrationDate?: string;
  registeredAt?: string;
  accountActivatedAt?: string;

  recordType: 'buyer' | 'seller' | 'delivery' | 'service';
  accountType: 'buyer' | 'seller' | 'delivery_agent' | 'service_executor';
  userId: string;
  fullName: string;
  email: string;
  phone: string;
  createdAt?: string;
  updatedAt?: string;
  buyerId?: string;
  sellerId?: string;
  emailVerified?: boolean;
  phoneVerified?: boolean;
  sellerTypeLabel?: string;
  spaceType?: string;
  spaceName?: string;
  categories?: string[];
  subcategories?: string[];
  shopStatus?: string;
  [key: string]: any;
};

const SCOPE_META: Record<DirectoryScope, { title: string; subtitle: string; endpoint: string }> = {
  users: {
    title: 'All Users',
    subtitle: 'Every buyer and seller account registered across the marketplace.',
    endpoint: 'users',
  },
  buyers: {
    title: 'Buyer Registrations',
    subtitle: 'Only buyer accounts created through the buyer frontend.',
    endpoint: 'buyers',
  },
  sellers: {
    title: 'Seller Registrations',
    subtitle: 'Only seller accounts, including seller type and shop metadata from seller1.',
    endpoint: 'sellers',
  },
};

export function normalizeSellerType(item: Partial<DirectoryRecord>): { key: SellerTypeKey; label: string } {
  const rawCandidate =
    item.spaceType ||
    item.space_type ||
    item.shop_type ||
    item.shopType ||
    item.sellerType ||
    item.seller_type ||
    item.type ||
    item.sellerTypeLabel ||
    '';

  const normalized = String(rawCandidate).trim().toLowerCase().replace(/[\s-]+/g, '_');
  const matchedKey = SELLER_TYPE_SYNONYMS[normalized];

  if (matchedKey) {
    return { key: matchedKey, label: SELLER_TYPE_DISPLAY[matchedKey] };
  }

  if (normalized.includes('hybrid')) {
    return { key: 'hybrid_seller', label: SELLER_TYPE_DISPLAY.hybrid_seller };
  }

  if (normalized.includes('service')) {
    return { key: 'services', label: SELLER_TYPE_DISPLAY.services };
  }

  return { key: 'goods', label: SELLER_TYPE_DISPLAY.goods };
}

export function formatJoinedDate(item: DirectoryRecord): { dateStr: string; timeStr: string } {
  const rawDate =
    item.createdAt ||
    item.seller_created_at ||
    item.buyer_created_at ||
    item.created_at ||
    item.joinedAt ||
    item.joiningDate ||
    item.registrationDate ||
    item.registeredAt ||
    item.accountActivatedAt ||
    item.updatedAt;

  if (rawDate) {
    const parsed = new Date(rawDate);
    if (!Number.isNaN(parsed.getTime())) {
      return {
        dateStr: parsed.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }),
        timeStr: parsed.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };
    }
  }

  const candidateId = item.userId || item.buyerId || item.sellerId || item.shop_id || item.buyer_id || item.seller_id;
  if (typeof candidateId === 'string' && /^[0-9a-fA-F]{24}$/.test(candidateId)) {
    const seconds = parseInt(candidateId.substring(0, 8), 16);
    if (!Number.isNaN(seconds) && seconds > 1577836800) {
      const parsed = new Date(seconds * 1000);
      return {
        dateStr: parsed.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }),
        timeStr: parsed.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };
    }
  }

  return { dateStr: 'Recently joined', timeStr: '' };
}

function summarizeCategories(categories?: string[]) {
  if (!Array.isArray(categories) || categories.length === 0) {
    return 'None';
  }

  return categories.slice(0, 2).join(', ') + (categories.length > 2 ? ` +${categories.length - 2}` : '');
}

export function AdminDirectoryPage({ scope }: { scope: DirectoryScope }) {
  const meta = SCOPE_META[scope];
  const [items, setItems] = useState<DirectoryRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [sellerTypeFilter, setSellerTypeFilter] = useState<'all' | SellerTypeKey>('all');
  const [reloadToken, setReloadToken] = useState(0);

  const isBuyerScope = scope === 'buyers';
  const isSellerScope = scope === 'sellers';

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

  const sellerTypeCounts = useMemo(() => {
    if (!isSellerScope) {
      return { all: items.length, goods: 0, services: 0, hybrid_seller: 0 };
    }

    const counts = { all: items.length, goods: 0, services: 0, hybrid_seller: 0 };
    items.forEach((item) => {
      const typeInfo = normalizeSellerType(item);
      counts[typeInfo.key] += 1;
    });

    return counts;
  }, [items, isSellerScope]);

  const visibleItems = useMemo(() => {
    let result = items;

    if (isSellerScope && sellerTypeFilter !== 'all') {
      result = result.filter((item) => normalizeSellerType(item).key === sellerTypeFilter);
    }

    const normalizedSearch = searchTerm.trim().toLowerCase();
    if (!normalizedSearch) {
      return result;
    }

    return result.filter((item) => {
      const typeInfo = normalizeSellerType(item);
      const joined = formatJoinedDate(item);
      const searchableText = [
        item.fullName,
        item.email,
        item.phone,
        item.userId,
        item.buyerId,
        item.sellerId,
        item.spaceType,
        item.shop_name,
        item.spaceName,
        typeInfo.label,
        typeInfo.key,
        joined.dateStr,
        ...(item.categories || []),
        ...(item.subcategories || []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return searchableText.includes(normalizedSearch);
    });
  }, [items, isSellerScope, sellerTypeFilter, searchTerm]);

  return (
    <div className="space-y-4 sm:space-y-6 animate-fade-in">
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
              className="w-full sm:w-64 rounded-xl border border-zinc-200 bg-white py-2 pl-9 pr-4 text-[13px] sm:text-sm text-zinc-900 placeholder:text-zinc-400 transition-all focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 shadow-xs"
            />
          </div>

          {isSellerScope ? (
            <select
              value={sellerTypeFilter}
              onChange={(event) => setSellerTypeFilter(event.target.value as 'all' | SellerTypeKey)}
              className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-[13px] sm:text-sm font-medium text-zinc-700 shadow-xs focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 cursor-pointer"
            >
              <option value="all">All Seller Types</option>
              <option value="goods">Goods seller</option>
              <option value="services">Services seller</option>
              <option value="hybrid_seller">Hybrid seller</option>
            </select>
          ) : null}

          <button
            type="button"
            onClick={() => setReloadToken((prev) => prev + 1)}
            className="flex flex-1 sm:flex-none items-center justify-center gap-1.5 sm:gap-2 rounded-xl border border-zinc-200 bg-white px-3 sm:px-4 py-2 text-[13px] sm:text-sm font-medium text-zinc-700 transition-all hover:bg-zinc-100 hover:text-zinc-900 shadow-xs cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            Reload
          </button>
          <button
            type="button"
            onClick={() => {
              setSearchTerm('');
              setSellerTypeFilter('all');
            }}
            className="flex flex-1 sm:flex-none items-center justify-center gap-1.5 sm:gap-2 rounded-xl border border-zinc-200 bg-white px-3 sm:px-4 py-2 text-[13px] sm:text-sm font-medium text-zinc-700 transition-all hover:bg-zinc-100 hover:text-zinc-900 shadow-xs cursor-pointer"
          >
            <Filter className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            Clear
          </button>
        </div>
      </div>

      {isSellerScope ? (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSellerTypeFilter('all')}
            className={`inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
              sellerTypeFilter === 'all'
                ? 'bg-zinc-900 text-white shadow-xs'
                : 'border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100'
            }`}
          >
            <span>All Sellers</span>
            <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${sellerTypeFilter === 'all' ? 'bg-zinc-800 text-zinc-300' : 'bg-zinc-100 text-zinc-600'}`}>
              {sellerTypeCounts.all}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setSellerTypeFilter('goods')}
            className={`inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
              sellerTypeFilter === 'goods'
                ? 'bg-zinc-900 text-white shadow-xs'
                : 'border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100'
            }`}
          >
            <span>Goods seller</span>
            <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${sellerTypeFilter === 'goods' ? 'bg-zinc-800 text-zinc-300' : 'bg-zinc-100 text-zinc-600'}`}>
              {sellerTypeCounts.goods}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setSellerTypeFilter('services')}
            className={`inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
              sellerTypeFilter === 'services'
                ? 'bg-zinc-900 text-white shadow-xs'
                : 'border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100'
            }`}
          >
            <span>Services seller</span>
            <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${sellerTypeFilter === 'services' ? 'bg-zinc-800 text-zinc-300' : 'bg-zinc-100 text-zinc-600'}`}>
              {sellerTypeCounts.services}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setSellerTypeFilter('hybrid_seller')}
            className={`inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
              sellerTypeFilter === 'hybrid_seller'
                ? 'bg-zinc-900 text-white shadow-xs'
                : 'border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100'
            }`}
          >
            <span>Hybrid seller</span>
            <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${sellerTypeFilter === 'hybrid_seller' ? 'bg-zinc-800 text-zinc-300' : 'bg-zinc-100 text-zinc-600'}`}>
              {sellerTypeCounts.hybrid_seller}
            </span>
          </button>
        </div>
      ) : null}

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
                {scope === 'users' ? (
                  <>
                    <th className="px-4 sm:px-6 py-3 sm:py-3.5">Account</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-3.5">Account Type</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-3.5">Identifier</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-3.5">Contact</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-3.5">Joined</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-3.5 text-right">Actions</th>
                  </>
                ) : isBuyerScope ? (
                  <>
                    <th className="px-4 sm:px-6 py-3 sm:py-3.5">Buyer</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-3.5">Buyer ID</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-3.5">Contact</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-3.5">Verification</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-3.5">Joined</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-3.5 text-right">Actions</th>
                  </>
                ) : (
                  <>
                    <th className="px-4 sm:px-6 py-3 sm:py-3.5">Seller</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-3.5">Seller Type</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-3.5">Shop</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-3.5">Categories</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-3.5">Verification</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-3.5">Joined</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-3.5 text-right">Actions</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {isLoading ? (
                <tr>
                  <td className="px-6 py-12 text-center text-sm text-zinc-400" colSpan={6}>
                    <div className="flex items-center justify-center gap-2">
                      <RefreshCw className="h-4 w-4 animate-spin text-zinc-900" />
                      Loading {scope}...
                    </div>
                  </td>
                </tr>
              ) : visibleItems.length > 0 ? (
                visibleItems.map((item) => {
                  const isSeller = item.recordType === 'seller';
                  const isDelivery = item.recordType === 'delivery';
                  const isService = item.recordType === 'service';
                  const initials = item.fullName?.charAt(0)?.toUpperCase() || 'U';
                  const sellerTypeInfo = normalizeSellerType(item);
                  const typeLabel = isSeller 
                    ? sellerTypeInfo.label 
                    : isDelivery 
                    ? 'Delivery Agent' 
                    : isService 
                    ? 'Service Executor' 
                    : 'Buyer';
                  const identifier = item.buyerId || item.sellerId || item.userId;
                  const categoriesText = summarizeCategories(item.categories);
                  const joined = formatJoinedDate(item);

                  return (
                    <tr key={`${item.recordType}-${item.userId}`} className="transition-colors hover:bg-zinc-50/80">
                      {scope === 'users' ? (
                        <>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-900 font-bold text-white text-xs shadow-xs shrink-0">
                                {initials}
                              </div>
                              <div className="min-w-0 max-w-[170px] sm:max-w-[220px]">
                                <p className="truncate text-sm font-semibold text-zinc-900">{item.fullName}</p>
                                <p className="truncate text-xs text-zinc-400">{item.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              isSeller && sellerTypeInfo.key === 'goods'
                                ? 'border border-zinc-900 bg-zinc-900 text-white'
                                : isSeller && sellerTypeInfo.key === 'services'
                                ? 'border border-zinc-300 bg-zinc-100 text-zinc-900'
                                : isSeller && sellerTypeInfo.key === 'hybrid_seller'
                                ? 'border border-zinc-400 bg-zinc-200/90 text-zinc-900 font-bold'
                                : 'border border-zinc-200 bg-zinc-100 text-zinc-800'
                            }`}>
                              {typeLabel}
                            </span>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-mono text-zinc-600">{identifier}</td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm text-zinc-600">
                            <div>{item.phone}</div>
                            <div className="mt-0.5 text-xs text-zinc-400">{item.email}</div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm text-zinc-700 whitespace-nowrap">
                            <div className="font-medium text-zinc-900">{joined.dateStr}</div>
                            {joined.timeStr ? <div className="mt-0.5 text-[11px] text-zinc-400">{joined.timeStr}</div> : null}
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-right">
                            <div className="flex items-center justify-end gap-1.5 sm:gap-2">
                              <button type="button" className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-900 cursor-pointer">
                                <Edit className="h-4 w-4" />
                              </button>
                              <button type="button" className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-900 cursor-pointer">
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </>
                      ) : isBuyerScope ? (
                        <>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-900 font-bold text-white text-xs shadow-xs shrink-0">
                                {initials}
                              </div>
                              <div className="min-w-0 max-w-[170px] sm:max-w-[220px]">
                                <p className="truncate text-sm font-semibold text-zinc-900">{item.fullName}</p>
                                <p className="truncate text-xs text-zinc-400">{item.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-mono text-zinc-600">{item.buyerId}</td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm text-zinc-600">
                            <div>{item.phone}</div>
                            <div className="mt-0.5 text-xs text-zinc-400">{item.email}</div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <div className="flex flex-wrap gap-2">
                              <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${item.emailVerified ? 'border-zinc-900 bg-zinc-900 text-white' : 'border-zinc-200 bg-zinc-100 text-zinc-500'}`}>
                                {item.emailVerified ? <CheckCircle className="h-3.5 w-3.5 text-white" /> : <XCircle className="h-3.5 w-3.5 text-zinc-400" />}
                                Email {item.emailVerified ? 'Verified' : 'Pending'}
                              </span>
                              <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${item.phoneVerified ? 'border-zinc-900 bg-zinc-900 text-white' : 'border-zinc-200 bg-zinc-100 text-zinc-500'}`}>
                                {item.phoneVerified ? <CheckCircle className="h-3.5 w-3.5 text-white" /> : <XCircle className="h-3.5 w-3.5 text-zinc-400" />}
                                Phone {item.phoneVerified ? 'Verified' : 'Pending'}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm text-zinc-700 whitespace-nowrap">
                            <div className="font-medium text-zinc-900">{joined.dateStr}</div>
                            {joined.timeStr ? <div className="mt-0.5 text-[11px] text-zinc-400">{joined.timeStr}</div> : null}
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-right">
                            <div className="flex items-center justify-end gap-1.5 sm:gap-2">
                              <button type="button" className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-900 cursor-pointer">
                                <Edit className="h-4 w-4" />
                              </button>
                              <button type="button" className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-900 cursor-pointer">
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-100 border border-zinc-200 text-zinc-900 font-bold shadow-xs shrink-0">
                                <Store className="h-4 w-4 text-zinc-900" />
                              </div>
                              <div className="min-w-0 max-w-[170px] sm:max-w-[220px]">
                                <p className="truncate text-sm font-semibold text-zinc-900">{item.fullName}</p>
                                <p className="truncate text-xs text-zinc-400">{item.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${
                              sellerTypeInfo.key === 'goods'
                                ? 'border border-zinc-900 bg-zinc-900 text-white'
                                : sellerTypeInfo.key === 'services'
                                ? 'border border-zinc-300 bg-zinc-100 text-zinc-900'
                                : 'border border-zinc-400 bg-zinc-200/90 text-zinc-900 font-bold'
                            }`}>
                              {sellerTypeInfo.label}
                            </span>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm text-zinc-700">
                            <div className="font-medium text-zinc-900">{item.shop_name || item.spaceName || 'Unknown shop'}</div>
                            <div className="mt-0.5 text-xs font-mono text-zinc-400">{item.sellerId}</div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm text-zinc-600">
                            <div>{categoriesText}</div>
                            <div className="mt-0.5 text-xs text-zinc-400 capitalize">{sellerTypeInfo.label}</div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <div className="flex flex-wrap gap-2">
                              <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${item.emailVerified ? 'border-zinc-900 bg-zinc-900 text-white' : 'border-zinc-200 bg-zinc-100 text-zinc-500'}`}>
                                {item.emailVerified ? <CheckCircle className="h-3.5 w-3.5 text-white" /> : <XCircle className="h-3.5 w-3.5 text-zinc-400" />}
                                Email {item.emailVerified ? 'Verified' : 'Pending'}
                              </span>
                              <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${item.phoneVerified ? 'border-zinc-900 bg-zinc-900 text-white' : 'border-zinc-200 bg-zinc-100 text-zinc-500'}`}>
                                {item.phoneVerified ? <CheckCircle className="h-3.5 w-3.5 text-white" /> : <XCircle className="h-3.5 w-3.5 text-zinc-400" />}
                                Phone {item.phoneVerified ? 'Verified' : 'Pending'}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm text-zinc-700 whitespace-nowrap">
                            <div className="font-medium text-zinc-900">{joined.dateStr}</div>
                            {joined.timeStr ? <div className="mt-0.5 text-[11px] text-zinc-400">{joined.timeStr}</div> : null}
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-right">
                            <div className="flex items-center justify-end gap-1.5 sm:gap-2">
                              <button type="button" className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-900 cursor-pointer">
                                <Edit className="h-4 w-4" />
                              </button>
                              <button type="button" className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-900 cursor-pointer">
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
                  <td className="px-6 py-12 text-center text-sm text-zinc-500" colSpan={6}>
                    No {scope} found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-t border-zinc-200 bg-zinc-50/50 px-4 sm:px-6 py-3.5">
          <p className="text-[11px] sm:text-xs text-zinc-500">
            Showing {visibleItems.length} of {items.length} {scope}
          </p>
          <p className="text-[11px] sm:text-xs text-zinc-400">
            {scope === 'users' ? 'All registered buyer and seller accounts' : scope === 'buyers' ? 'Buyer registrations' : 'Seller registrations'}
          </p>
        </div>
      </div>
    </div>
  );
}