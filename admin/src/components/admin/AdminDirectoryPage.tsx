"use client";

import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle, Edit, Filter, RefreshCw, Search, Store, Trash2, XCircle } from 'lucide-react';

type DirectoryScope = 'users' | 'buyers' | 'sellers';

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

const SELLER_TYPE_LABELS: Record<string, string> = {
  goods: 'Goods Seller',
  services: 'Service Seller',
  hybrid_seller: 'Hybrid Seller',
};

function getSellerTypeLabel(spaceType?: string | null) {
  if (!spaceType) {
    return 'Seller';
  }

  return SELLER_TYPE_LABELS[String(spaceType)] || String(spaceType).replace(/_/g, ' ');
}

function formatDate(value?: string) {
  if (!value) {
    return 'Unknown';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString();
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
        item.fullName,
        item.email,
        item.phone,
        item.userId,
        item.buyerId,
        item.sellerId,
        item.spaceType,
        item.shop_name,
        item.spaceName,
        item.sellerTypeLabel,
        ...(item.categories || []),
        ...(item.subcategories || []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return searchableText.includes(normalizedSearch);
    });
  }, [items, searchTerm]);

  const isBuyerScope = scope === 'buyers';
  const isSellerScope = scope === 'sellers';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white">{meta.title}</h2>
          <p className="mt-1 text-sm text-slate-400">{meta.subtitle}</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder={`Search ${scope}...`}
              className="w-72 rounded-lg border border-slate-700 bg-[#1e293b] py-2 pl-9 pr-4 text-sm text-slate-200 transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <button
            type="button"
            onClick={() => setReloadToken((prev) => prev + 1)}
            className="flex items-center gap-2 rounded-lg border border-slate-700 bg-[#1e293b] px-4 py-2 text-sm transition-colors hover:bg-slate-800"
          >
            <RefreshCw className="h-4 w-4" />
            Reload
          </button>
          <button
            type="button"
            onClick={() => {
              setSearchTerm('');
            }}
            className="flex items-center gap-2 rounded-lg border border-slate-700 bg-[#1e293b] px-4 py-2 text-sm transition-colors hover:bg-slate-800"
          >
            <Filter className="h-4 w-4" />
            Clear
          </button>
        </div>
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

      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-[#1e293b] shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-800/50 text-xs font-medium uppercase tracking-wider text-slate-400">
                {scope === 'users' ? (
                  <>
                    <th className="px-6 py-4">Account</th>
                    <th className="px-6 py-4">Account Type</th>
                    <th className="px-6 py-4">Identifier</th>
                    <th className="px-6 py-4">Contact</th>
                    <th className="px-6 py-4">Joined</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </>
                ) : isBuyerScope ? (
                  <>
                    <th className="px-6 py-4">Buyer</th>
                    <th className="px-6 py-4">Buyer ID</th>
                    <th className="px-6 py-4">Contact</th>
                    <th className="px-6 py-4">Verification</th>
                    <th className="px-6 py-4">Joined</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </>
                ) : (
                  <>
                    <th className="px-6 py-4">Seller</th>
                    <th className="px-6 py-4">Seller Type</th>
                    <th className="px-6 py-4">Shop</th>
                    <th className="px-6 py-4">Categories</th>
                    <th className="px-6 py-4">Verification</th>
                    <th className="px-6 py-4">Joined</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {isLoading ? (
                <tr>
                  <td className="px-6 py-10 text-center text-sm text-slate-400" colSpan={6}>
                    <div className="flex items-center justify-center gap-2">
                      <RefreshCw className="h-4 w-4 animate-spin" />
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
                  const typeLabel = isSeller 
                    ? item.sellerTypeLabel || getSellerTypeLabel(item.spaceType) 
                    : isDelivery 
                    ? 'Delivery Agent' 
                    : isService 
                    ? 'Service Executor' 
                    : 'Buyer';
                  const identifier = item.buyerId || item.sellerId || item.userId;
                  const categoriesText = summarizeCategories(item.categories);

                  return (
                    <tr key={`${item.recordType}-${item.userId}`} className="transition-colors hover:bg-slate-800/20">
                      {scope === 'users' ? (
                        <>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className={`flex h-10 w-10 items-center justify-center rounded-full font-bold text-white shadow-md ${
                                isSeller 
                                  ? 'bg-gradient-to-br from-amber-500 to-orange-500' 
                                  : isDelivery 
                                  ? 'bg-gradient-to-br from-cyan-500 to-blue-500' 
                                  : isService 
                                  ? 'bg-gradient-to-br from-purple-500 to-pink-500' 
                                  : 'bg-gradient-to-br from-indigo-500 to-purple-500'
                              }`}>
                                {initials}
                              </div>
                              <div>
                                <p className="text-sm font-medium text-slate-200">{item.fullName}</p>
                                <p className="text-xs text-slate-500">{item.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                              isSeller 
                                ? 'border-amber-500/30 bg-amber-500/10 text-amber-300' 
                                : isDelivery 
                                ? 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300' 
                                : isService 
                                ? 'border-purple-500/30 bg-purple-500/10 text-purple-300' 
                                : 'border-indigo-500/30 bg-indigo-500/10 text-indigo-300'
                            }`}>
                              {typeLabel}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-slate-300">{identifier}</td>
                          <td className="px-6 py-4 text-sm text-slate-400">
                            <div>{item.phone}</div>
                            <div className="mt-1 text-xs text-slate-500">{item.email}</div>
                          </td>
                          <td className="px-6 py-4 text-sm text-slate-400">{formatDate(item.createdAt)}</td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button type="button" className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-indigo-400/10 hover:text-indigo-400">
                                <Edit className="h-4 w-4" />
                              </button>
                              <button type="button" className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-rose-400/10 hover:text-rose-400">
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </>
                      ) : isBuyerScope ? (
                        <>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 font-bold text-white shadow-md">
                                {initials}
                              </div>
                              <div>
                                <p className="text-sm font-medium text-slate-200">{item.fullName}</p>
                                <p className="text-xs text-slate-500">{item.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-sm text-slate-300">{item.buyerId}</td>
                          <td className="px-6 py-4 text-sm text-slate-400">
                            <div>{item.phone}</div>
                            <div className="mt-1 text-xs text-slate-500">{item.email}</div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex flex-wrap gap-2">
                              <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${item.emailVerified ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400' : 'border-rose-500/20 bg-rose-500/10 text-rose-400'}`}>
                                {item.emailVerified ? <CheckCircle className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                                Email {item.emailVerified ? 'Verified' : 'Pending'}
                              </span>
                              <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${item.phoneVerified ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400' : 'border-rose-500/20 bg-rose-500/10 text-rose-400'}`}>
                                {item.phoneVerified ? <CheckCircle className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                                Phone {item.phoneVerified ? 'Verified' : 'Pending'}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-sm text-slate-400">{formatDate(item.createdAt)}</td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-2">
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
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-cyan-500 font-bold text-white shadow-md">
                                <Store className="h-5 w-5" />
                              </div>
                              <div>
                                <p className="text-sm font-medium text-slate-200">{item.fullName}</p>
                                <p className="text-xs text-slate-500">{item.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className="inline-flex rounded-full border border-indigo-500/20 bg-indigo-500/10 px-2.5 py-0.5 text-xs font-medium text-indigo-300">
                              {typeLabel}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-slate-300">
                            <div>{item.shop_name || item.spaceName || 'Unknown shop'}</div>
                            <div className="mt-1 text-xs text-slate-500">{item.sellerId}</div>
                          </td>
                          <td className="px-6 py-4 text-sm text-slate-400">
                            <div>{categoriesText}</div>
                            <div className="mt-1 text-xs text-slate-500">{item.spaceType || 'unknown'}</div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex flex-wrap gap-2">
                              <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${item.emailVerified ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400' : 'border-rose-500/20 bg-rose-500/10 text-rose-400'}`}>
                                {item.emailVerified ? <CheckCircle className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                                Email {item.emailVerified ? 'Verified' : 'Pending'}
                              </span>
                              <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${item.phoneVerified ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400' : 'border-rose-500/20 bg-rose-500/10 text-rose-400'}`}>
                                {item.phoneVerified ? <CheckCircle className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                                Phone {item.phoneVerified ? 'Verified' : 'Pending'}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-sm text-slate-400">{formatDate(item.createdAt)}</td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-2">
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
                  <td className="px-6 py-10 text-center text-sm text-slate-400" colSpan={6}>
                    No {scope} found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-slate-800 bg-slate-800/20 px-6 py-4">
          <p className="text-xs text-slate-500">
            Showing {visibleItems.length} of {items.length} {scope}
          </p>
          <p className="text-xs text-slate-500">
            {scope === 'users' ? 'All registered buyer and seller accounts' : scope === 'buyers' ? 'Buyer frontend registrations' : 'Seller frontend registrations'}
          </p>
        </div>
      </div>
    </div>
  );
}