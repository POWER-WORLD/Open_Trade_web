"use client";

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  CheckCircle,
  Eye,
  Filter,
  RefreshCw,
  Search,
  ShoppingBag,
  Store,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Skeleton } from '@/components/ui/LoadingSkeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { PaginationBar } from '@/components/ui/PaginationBar';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { adminFetchJson, buildAdminQueryUrl, extractPaginatedList } from '@/lib/adminClient';

export type DirectoryScope = 'users' | 'buyers' | 'sellers';

export type SellerTypeKey = 'goods' | 'services' | 'hybrid_seller';
export type UserRoleFilterKey = 'all' | 'sellers' | 'buyers';
export type StatusFilterKey = 'all' | 'active' | 'inactive' | 'suspended';

export const SELLER_TYPE_DISPLAY: Record<SellerTypeKey, string> = {
  goods: 'Goods seller',
  services: 'Services seller',
  hybrid_seller: 'Hybrid seller',
};

const PAGE_SIZE = 25;

export type DirectoryRecord = {
  record_type?: 'buyer' | 'seller' | 'user';
  account_type?: 'buyer' | 'seller' | 'user';

  user_id?: string;

  buyer_id?: string;
  buyer_full_name?: string;
  buyer_email?: string;
  buyer_phone_number?: string;
  buyer_email_verified?: boolean;
  buyer_phone_verified?: boolean;
  buyer_account_status?: string;
  buyer_created_at?: string;
  buyer_updated_at?: string;

  seller_id?: string;
  seller_full_name?: string;
  seller_email?: string;
  seller_phone_number?: string;
  seller_email_verified?: boolean;
  seller_phone_verified?: boolean;
  seller_account_status?: string;
  seller_verification_status?: string;
  seller_created_at?: string;
  seller_updated_at?: string;
  seller_type_label?: string;

  shop_id?: string;
  shop_name?: string;
  shop_status?: string;
  shop_type?: string;
  seller_space_categories?: string[];
  seller_space_subcategories?: string[];

  // Fallbacks
  account_status?: string;
  status?: string;
  created_at?: string;
  updated_at?: string;
};

interface DirectoryServerCounts {
  all?: number;
  sellers?: number;
  buyers?: number;
  sellerTypes?: Partial<Record<'all' | SellerTypeKey, number>>;
  statuses?: Partial<Record<StatusFilterKey, number>>;
}

const SCOPE_META: Record<DirectoryScope, { title: string; subtitle: string; endpoint: string }> = {
  users: {
    title: 'All Users',
    subtitle: 'Every registered seller and buyer across the marketplace.',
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

export function isSellerItem(item: Partial<DirectoryRecord>): boolean {
  return (
    item.record_type === 'seller' ||
    item.account_type === 'seller' ||
    Boolean(item.seller_id || item.shop_id)
  );
}

export function isBuyerItem(item: Partial<DirectoryRecord>): boolean {
  return (
    item.record_type === 'buyer' ||
    item.account_type === 'buyer' ||
    (Boolean(item.buyer_id) && !isSellerItem(item))
  );
}

export function normalizeSellerType(item: Partial<DirectoryRecord>): { key: SellerTypeKey; label: string } {
  const rawType = String(item.shop_type || 'goods').toLowerCase().trim();
  if (rawType.includes('service')) {
    return { key: 'services', label: SELLER_TYPE_DISPLAY.services };
  }
  if (rawType.includes('hybrid')) {
    return { key: 'hybrid_seller', label: SELLER_TYPE_DISPLAY.hybrid_seller };
  }
  return { key: 'goods', label: SELLER_TYPE_DISPLAY.goods };
}

export function formatJoinedDate(item: DirectoryRecord): { dateStr: string; timeStr: string } {
  const rawDate =
    item.buyer_created_at ||
    item.seller_created_at ||
    item.created_at;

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

  return { dateStr: 'Recently joined', timeStr: '' };
}

function summarizeCategories(categories?: string[]) {
  if (!Array.isArray(categories) || categories.length === 0) {
    return 'None';
  }

  return categories.slice(0, 2).join(', ') + (categories.length > 2 ? ` +${categories.length - 2}` : '');
}

function readNum(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

export function AdminDirectoryPage({ scope }: { scope: DirectoryScope }) {
  const meta = SCOPE_META[scope];
  const [items, setItems] = useState<DirectoryRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebouncedValue(searchTerm, 300);
  const [userRoleFilter, setUserRoleFilter] = useState<UserRoleFilterKey>('all');
  const [sellerTypeFilter, setSellerTypeFilter] = useState<'all' | SellerTypeKey>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilterKey>('all');
  const [page, setPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isServerPaginated, setIsServerPaginated] = useState(false);
  const [serverCounts, setServerCounts] = useState<DirectoryServerCounts | null>(null);
  const router = useRouter();
  const [reloadToken, setReloadToken] = useState(0);
  const [actionNotification, setActionNotification] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.get('deleted') === '1') {
        window.history.replaceState({}, '', window.location.pathname);
        return 'User account was successfully deleted.';
      }
    }
    return null;
  });

  const isUsersScope = scope === 'users';
  const isBuyerScope = scope === 'buyers';
  const isSellerScope = scope === 'sellers';

  const navigateToUserDetails = (item: DirectoryRecord) => {
    const isSeller = isSellerItem(item);
    const targetId = isSeller
      ? (item.seller_id || item.shop_id || item.user_id || '')
      : (item.buyer_id || item.user_id || '');

    const role = isSeller ? 'seller' : 'buyer';

    if (targetId) {
      router.push(`/users/${encodeURIComponent(targetId)}?type=${role}`);
    }
  };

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
          status: statusFilter !== 'all' ? statusFilter : undefined,
          role: isUsersScope && userRoleFilter !== 'all' ? userRoleFilter : undefined,
          sellerType:
            (isSellerScope || (isUsersScope && userRoleFilter === 'sellers')) && sellerTypeFilter !== 'all'
              ? sellerTypeFilter
              : undefined,
        });

        const payload = await adminFetchJson<unknown>(url, {
          signal: controller.signal,
          bypassCache: reloadToken > 0,
        });

        if (controller.signal.aborted) return;

        const parsed = extractPaginatedList<DirectoryRecord>(
          payload,
          ['users', 'items', meta.endpoint],
          page,
          PAGE_SIZE
        );

        setItems(parsed.items);
        setTotalItems(parsed.total);
        setTotalPages(parsed.totalPages);
        setIsServerPaginated(parsed.isPaginated);
        setServerCounts((parsed.counts as DirectoryServerCounts | undefined) ?? null);
      } catch (requestError: unknown) {
        if (controller.signal.aborted) return;
        setItems([]);
        setTotalItems(0);
        setTotalPages(1);
        setServerCounts(null);
        setError(requestError instanceof Error ? requestError.message : `Unable to load ${meta.title.toLowerCase()}.`);
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    void loadItems();
    return () => controller.abort();
  }, [
    meta.endpoint,
    meta.title,
    page,
    debouncedSearch,
    statusFilter,
    userRoleFilter,
    sellerTypeFilter,
    isUsersScope,
    isSellerScope,
    reloadToken,
  ]);

  const userRoleCounts = useMemo(() => {
    let sellers = 0;
    let buyers = 0;
    items.forEach((item) => {
      if (isSellerItem(item)) sellers += 1;
      else buyers += 1;
    });

    if (serverCounts) {
      return {
        all: readNum(serverCounts.all) ?? totalItems,
        sellers: readNum(serverCounts.sellers) ?? sellers,
        buyers: readNum(serverCounts.buyers) ?? buyers,
      };
    }

    return {
      all: items.length,
      sellers,
      buyers,
    };
  }, [items, serverCounts, totalItems]);

  const sellerTypeCounts = useMemo(() => {
    const localCounts = { all: 0, goods: 0, services: 0, hybrid_seller: 0 };
    items.forEach((item) => {
      if (isSellerItem(item)) {
        localCounts.all += 1;
        const typeInfo = normalizeSellerType(item);
        localCounts[typeInfo.key] += 1;
      }
    });

    const remote = serverCounts?.sellerTypes;
    if (remote) {
      return {
        all: readNum(remote.all) ?? readNum(serverCounts?.sellers) ?? localCounts.all,
        goods: readNum(remote.goods) ?? localCounts.goods,
        services: readNum(remote.services) ?? localCounts.services,
        hybrid_seller: readNum(remote.hybrid_seller) ?? localCounts.hybrid_seller,
      };
    }

    return localCounts;
  }, [items, serverCounts]);

  const statusCounts = useMemo(() => {
    let active = 0;
    let inactive = 0;
    let suspended = 0;

    items.forEach((item) => {
      const st = String(
        item.seller_account_status ||
        item.buyer_account_status ||
        item.account_status ||
        item.shop_status ||
        'active'
      ).toLowerCase();

      if (st === 'active') active += 1;
      else if (['inactive', 'deactivated', 'draft'].includes(st)) inactive += 1;
      else if (['suspended', 'banned', 'blocked'].includes(st)) suspended += 1;
      else inactive += 1;
    });

    const remote = serverCounts?.statuses;
    if (remote) {
      return {
        all: readNum(remote.all) ?? readNum(serverCounts?.all) ?? totalItems,
        active: readNum(remote.active) ?? active,
        inactive: readNum(remote.inactive) ?? inactive,
        suspended: readNum(remote.suspended) ?? suspended,
      };
    }

    return {
      all: items.length,
      active,
      inactive,
      suspended,
    };
  }, [items, serverCounts, totalItems]);

  const filteredItems = useMemo(() => {
    if (isServerPaginated) {
      return items;
    }

    let result = items;

    if (isUsersScope && userRoleFilter !== 'all') {
      if (userRoleFilter === 'sellers') {
        result = result.filter(isSellerItem);
      } else if (userRoleFilter === 'buyers') {
        result = result.filter(isBuyerItem);
      }
    }

    if ((isSellerScope || (isUsersScope && userRoleFilter === 'sellers')) && sellerTypeFilter !== 'all') {
      result = result.filter((item) => normalizeSellerType(item).key === sellerTypeFilter);
    }

    if (statusFilter !== 'all') {
      result = result.filter((item) => {
        const itemStatus = String(
          item.seller_account_status ||
          item.buyer_account_status ||
          item.account_status ||
          item.shop_status ||
          'active'
        ).toLowerCase();

        if (statusFilter === 'active') {
          return itemStatus === 'active';
        }
        if (statusFilter === 'inactive') {
          return itemStatus === 'inactive' || itemStatus === 'deactivated' || itemStatus === 'draft';
        }
        if (statusFilter === 'suspended') {
          return itemStatus === 'suspended' || itemStatus === 'banned' || itemStatus === 'blocked';
        }
        return true;
      });
    }

    const normalizedSearch = debouncedSearch.trim().toLowerCase();
    if (!normalizedSearch) {
      return result;
    }

    return result.filter((item) => {
      const typeInfo = normalizeSellerType(item);
      const joined = formatJoinedDate(item);
      const seller_space_categories = item.seller_space_categories || [];
      const seller_space_subcategories = item.seller_space_subcategories || [];

      const searchableText = [
        item.buyer_full_name,
        item.seller_full_name,
        item.buyer_email,
        item.seller_email,
        item.buyer_phone_number,
        item.seller_phone_number,
        item.buyer_id,
        item.seller_id,
        item.user_id,
        item.shop_name,
        typeInfo.label,
        typeInfo.key,
        joined.dateStr,
        ...seller_space_categories,
        ...seller_space_subcategories,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return searchableText.includes(normalizedSearch);
    });
  }, [items, isServerPaginated, isUsersScope, isSellerScope, userRoleFilter, sellerTypeFilter, statusFilter, debouncedSearch]);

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
        breadcrumbs={[{ label: meta.title }]}
        title={meta.title}
        subtitle={meta.subtitle}
        badge={
          <span className="rounded-full bg-zinc-100 border border-zinc-200 px-2.5 py-0.5 text-xs font-semibold text-zinc-700">
            {effectiveTotalItems.toLocaleString()} accounts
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

            {(isSellerScope || (isUsersScope && userRoleFilter === 'sellers')) ? (
              <select
                value={sellerTypeFilter}
                onChange={(event) => {
                  setSellerTypeFilter(event.target.value as 'all' | SellerTypeKey);
                  setPage(1);
                }}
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
              disabled={isLoading}
              className="flex flex-1 sm:flex-none items-center justify-center gap-1.5 sm:gap-2 rounded-xl border border-zinc-200 bg-white px-3 sm:px-4 py-2 text-[13px] sm:text-sm font-medium text-zinc-700 transition-all hover:bg-zinc-100 hover:text-zinc-900 shadow-xs cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${isLoading ? 'animate-spin' : ''}`} />
              Reload
            </button>
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setUserRoleFilter('all');
                setSellerTypeFilter('all');
                setStatusFilter('all');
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

      {/* Notifications */}
      {actionNotification && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs sm:text-sm text-emerald-900 animate-fade-in shadow-xs">
          <div className="flex items-center gap-2">
            <CheckCircle className="h-4 w-4 text-emerald-600 shrink-0" />
            <span className="font-medium">{actionNotification}</span>
          </div>
          <button onClick={() => setActionNotification(null)} className="text-emerald-700 hover:text-emerald-950">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Unified Filter Pills Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-3.5">
        {(isUsersScope || isSellerScope) && (
          <div className="flex flex-wrap items-center gap-2">
            {isUsersScope ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setUserRoleFilter('all');
                    setSellerTypeFilter('all');
                    setPage(1);
                  }}
                  className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                    userRoleFilter === 'all'
                      ? 'bg-zinc-900 text-white shadow-xs'
                      : 'border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100'
                  }`}
                >
                  <Users className="h-3.5 w-3.5" />
                  <span>All Users</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      userRoleFilter === 'all' ? 'bg-zinc-800 text-zinc-200' : 'bg-zinc-100 text-zinc-600'
                    }`}
                  >
                    {userRoleCounts.all}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setUserRoleFilter('sellers');
                    setSellerTypeFilter('all');
                    setPage(1);
                  }}
                  className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                    userRoleFilter === 'sellers'
                      ? 'bg-zinc-900 text-white shadow-xs'
                      : 'border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100'
                  }`}
                >
                  <Store className="h-3.5 w-3.5" />
                  <span>Registered Sellers</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      userRoleFilter === 'sellers' ? 'bg-zinc-800 text-zinc-200' : 'bg-zinc-100 text-zinc-600'
                    }`}
                  >
                    {userRoleCounts.sellers}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setUserRoleFilter('buyers');
                    setSellerTypeFilter('all');
                    setPage(1);
                  }}
                  className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                    userRoleFilter === 'buyers'
                      ? 'bg-zinc-900 text-white shadow-xs'
                      : 'border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100'
                  }`}
                >
                  <ShoppingBag className="h-3.5 w-3.5" />
                  <span>Registered Buyers</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      userRoleFilter === 'buyers' ? 'bg-zinc-800 text-zinc-200' : 'bg-zinc-100 text-zinc-600'
                    }`}
                  >
                    {userRoleCounts.buyers}
                  </span>
                </button>

                {userRoleFilter === 'sellers' && (
                  <>
                    <div className="hidden sm:block h-4 w-px bg-zinc-200 shrink-0 mx-0.5" aria-hidden="true" />
                    <span className="text-xs font-medium text-zinc-500 mr-0.5">Type:</span>
                    {(['all', 'goods', 'services', 'hybrid_seller'] as const).map((typeKey) => {
                      const labelMap: Record<typeof typeKey, string> = {
                        all: 'All',
                        goods: 'Goods',
                        services: 'Services',
                        hybrid_seller: 'Hybrid',
                      };
                      return (
                        <button
                          key={typeKey}
                          type="button"
                          onClick={() => {
                            setSellerTypeFilter(typeKey);
                            setPage(1);
                          }}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                            sellerTypeFilter === typeKey
                              ? 'bg-zinc-900 text-white shadow-xs'
                              : 'border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100'
                          }`}
                        >
                          <span>{labelMap[typeKey]}</span>
                          <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${sellerTypeFilter === typeKey ? 'bg-zinc-800 text-zinc-200' : 'bg-zinc-100 text-zinc-600'}`}>
                            {sellerTypeCounts[typeKey]}
                          </span>
                        </button>
                      );
                    })}
                  </>
                )}
              </>
            ) : (
              <>
                <span className="text-xs font-medium text-zinc-500 mr-1">Specialization:</span>
                {(['all', 'goods', 'services', 'hybrid_seller'] as const).map((typeKey) => {
                  const labelMap: Record<typeof typeKey, string> = {
                    all: 'All Types',
                    goods: 'Goods seller',
                    services: 'Services seller',
                    hybrid_seller: 'Hybrid seller',
                  };
                  return (
                    <button
                      key={typeKey}
                      type="button"
                      onClick={() => {
                        setSellerTypeFilter(typeKey);
                        setPage(1);
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                        sellerTypeFilter === typeKey
                          ? 'bg-zinc-900 text-white shadow-xs'
                          : 'border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100'
                      }`}
                    >
                      <span>{labelMap[typeKey]}</span>
                      <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${sellerTypeFilter === typeKey ? 'bg-zinc-800 text-zinc-200' : 'bg-zinc-100 text-zinc-600'}`}>
                        {sellerTypeCounts[typeKey]}
                      </span>
                    </button>
                  );
                })}
              </>
            )}
          </div>
        )}

        <div className={`flex flex-wrap items-center gap-1.5 sm:gap-2 ${!isUsersScope && !isSellerScope ? 'w-full' : ''}`}>
          <span className="text-xs font-medium text-zinc-500 mr-1 flex items-center gap-1.5">
            <Filter className="h-3.5 w-3.5 text-zinc-400" />
            <span>Status:</span>
          </span>

          <button
            type="button"
            onClick={() => {
              setStatusFilter('all');
              setPage(1);
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-all cursor-pointer ${
              statusFilter === 'all'
                ? 'bg-zinc-900 text-white shadow-xs'
                : 'border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100'
            }`}
          >
            <span>All Statuses</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                statusFilter === 'all' ? 'bg-zinc-800 text-zinc-200' : 'bg-zinc-100 text-zinc-600'
              }`}
            >
              {statusCounts.all}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setStatusFilter('active');
              setPage(1);
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-all cursor-pointer ${
              statusFilter === 'active'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'border border-emerald-200 bg-emerald-50/60 text-emerald-800 hover:bg-emerald-100'
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${statusFilter === 'active' ? 'bg-white' : 'bg-emerald-500'}`} />
            <span>Active</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                statusFilter === 'active' ? 'bg-emerald-800 text-white' : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {statusCounts.active}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setStatusFilter('inactive');
              setPage(1);
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-all cursor-pointer ${
              statusFilter === 'inactive'
                ? 'bg-zinc-700 text-white shadow-xs'
                : 'border border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100'
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${statusFilter === 'inactive' ? 'bg-white' : 'bg-zinc-400'}`} />
            <span>Inactive / Deactivated</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                statusFilter === 'inactive' ? 'bg-zinc-800 text-white' : 'bg-zinc-200 text-zinc-700'
              }`}
            >
              {statusCounts.inactive}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setStatusFilter('suspended');
              setPage(1);
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-all cursor-pointer ${
              statusFilter === 'suspended'
                ? 'bg-amber-700 text-white shadow-xs'
                : 'border border-amber-200 bg-amber-50/60 text-amber-800 hover:bg-amber-100'
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${statusFilter === 'suspended' ? 'bg-white' : 'bg-amber-500'}`} />
            <span>Suspended / Banned</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                statusFilter === 'suspended' ? 'bg-amber-800 text-white' : 'bg-amber-100 text-amber-800'
              }`}
            >
              {statusCounts.suspended}
            </span>
          </button>
        </div>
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

      {/* Main Table */}
      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left whitespace-nowrap sm:whitespace-normal">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50/80 text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-zinc-600">
                {scope === 'users' ? (
                  <>
                    <th className="px-4 sm:px-6 py-3 sm:py-3.5">Account / User</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-3.5">Role & Type</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-3.5">Identifier</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-3.5">Contact</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-3.5">Status</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-3.5">Verification</th>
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
                    <th className="px-4 sm:px-6 py-3 sm:py-3.5">Shop / Storefront</th>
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
                Array.from({ length: 6 }).map((_, rIdx) => (
                  <tr key={`skel-row-${rIdx}`} className="border-b border-zinc-100">
                    <td className="px-4 sm:px-6 py-4">
                      <div className="flex items-center gap-3">
                        <Skeleton className="h-9 w-9 rounded-full shrink-0" />
                        <div className="space-y-1.5 flex-1">
                          <Skeleton className="h-4 w-32 rounded" />
                          <Skeleton className="h-3 w-20 rounded" />
                        </div>
                      </div>
                    </td>
                    {Array.from({ length: (scope === 'users' ? 8 : isBuyerScope ? 6 : 7) - 2 }).map((_, cIdx) => (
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
                  const isSeller = isSellerItem(item);
                  const isBuyer = isBuyerItem(item);

                  const displayName = isSeller
                    ? item.seller_full_name || 'Seller'
                    : item.buyer_full_name || 'Buyer';

                  const displayEmail = isSeller
                    ? item.seller_email || ''
                    : item.buyer_email || '';

                  const displayPhone = isSeller
                    ? item.seller_phone_number || ''
                    : item.buyer_phone_number || '';

                  const displayId = isSeller
                    ? item.seller_id || item.user_id || ''
                    : item.buyer_id || item.user_id || '';

                  const initials = displayName.charAt(0)?.toUpperCase() || (isSeller ? 'S' : 'B');
                  const sellerTypeInfo = normalizeSellerType(item);
                  const typeLabel = isSeller ? sellerTypeInfo.label : 'Buyer';
                  const isEmailVerified = Boolean(item.seller_email_verified ?? item.buyer_email_verified);
                  const isPhoneVerified = Boolean(item.seller_phone_verified ?? item.buyer_phone_verified);
                  const categoriesText = summarizeCategories(item.seller_space_categories || []);
                  const joined = formatJoinedDate(item);
                  const rawStatus = String(
                    item.seller_account_status ||
                    item.buyer_account_status ||
                    item.account_status ||
                    item.shop_status ||
                    'active'
                  ).toLowerCase();

                  return (
                    <tr
                      key={`${item.record_type || 'user'}-${displayId}`}
                      className="transition-colors hover:bg-zinc-50/80 cursor-pointer"
                      onClick={() => navigateToUserDetails(item)}
                    >
                      {scope === 'users' ? (
                        <>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <div className="flex items-center gap-3">
                              <div
                                className={`flex h-9 w-9 items-center justify-center rounded-xl font-bold text-xs shadow-xs shrink-0 ${
                                  isSeller
                                    ? 'bg-zinc-900 text-white'
                                    : 'bg-zinc-100 text-zinc-900 border border-zinc-200'
                                }`}
                              >
                                {isSeller ? (
                                  <Store className="h-4 w-4" />
                                ) : isBuyer ? (
                                  <ShoppingBag className="h-4 w-4" />
                                ) : (
                                  initials
                                )}
                              </div>
                              <div className="min-w-0 max-w-[170px] sm:max-w-[220px]">
                                <p className="truncate text-sm font-semibold text-zinc-900">{displayName}</p>
                                <p className="truncate text-xs text-zinc-400">{displayEmail}</p>
                                {isSeller && item.shop_name && (
                                  <div className="flex items-center gap-1 mt-0.5 text-[11px] font-medium text-zinc-600 truncate">
                                    <Store className="h-3 w-3 shrink-0 text-zinc-500" />
                                    <span className="truncate">{item.shop_name}</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                isSeller && sellerTypeInfo.key === 'goods'
                                  ? 'border border-zinc-900 bg-zinc-900 text-white'
                                  : isSeller && sellerTypeInfo.key === 'services'
                                  ? 'border border-zinc-300 bg-zinc-100 text-zinc-900'
                                  : isSeller && sellerTypeInfo.key === 'hybrid_seller'
                                  ? 'border border-zinc-400 bg-zinc-200/90 text-zinc-900 font-bold'
                                  : isBuyer
                                  ? 'border border-blue-200 bg-blue-50 text-blue-800'
                                  : 'border border-zinc-200 bg-zinc-100 text-zinc-800'
                              }`}
                            >
                              {typeLabel}
                            </span>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-mono text-zinc-600">
                            {displayId}
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm text-zinc-600">
                            <div>{displayPhone || '—'}</div>
                            <div className="mt-0.5 text-xs text-zinc-400">{displayEmail}</div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${
                                rawStatus === 'active'
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                  : rawStatus === 'suspended'
                                  ? 'border-amber-200 bg-amber-50 text-amber-700'
                                  : 'border-zinc-200 bg-zinc-100 text-zinc-600'
                              }`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  rawStatus === 'active'
                                    ? 'bg-emerald-500'
                                    : rawStatus === 'suspended'
                                    ? 'bg-amber-500'
                                    : 'bg-zinc-400'
                                }`}
                              />
                              {rawStatus}
                            </span>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <div className="flex flex-wrap gap-1.5">
                              <span
                                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                                  isEmailVerified
                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                    : 'border-zinc-200 bg-zinc-100 text-zinc-500'
                                }`}
                              >
                                {isEmailVerified ? <CheckCircle className="h-3 w-3 text-emerald-600" /> : <XCircle className="h-3 w-3 text-zinc-400" />}
                                Email
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                                  isPhoneVerified
                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                    : 'border-zinc-200 bg-zinc-100 text-zinc-500'
                                }`}
                              >
                                {isPhoneVerified ? <CheckCircle className="h-3 w-3 text-emerald-600" /> : <XCircle className="h-3 w-3 text-zinc-400" />}
                                Phone
                              </span>
                            </div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm text-zinc-700 whitespace-nowrap">
                            <div className="font-medium text-zinc-900">{joined.dateStr}</div>
                            {joined.timeStr ? <div className="mt-0.5 text-[11px] text-zinc-400">{joined.timeStr}</div> : null}
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-right" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center justify-end">
                              <button
                                type="button"
                                title="View User Details"
                                aria-label="View User Details"
                                onClick={() => navigateToUserDetails(item)}
                                className="rounded-lg p-1.5 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 cursor-pointer"
                              >
                                <Eye className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </>
                      ) : isBuyerScope ? (
                        <>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-900 font-bold text-white text-xs shadow-xs shrink-0">
                                <ShoppingBag className="h-4 w-4" />
                              </div>
                              <div className="min-w-0 max-w-[170px] sm:max-w-[220px]">
                                <p className="truncate text-sm font-semibold text-zinc-900">{item.buyer_full_name || 'Buyer'}</p>
                                <p className="truncate text-xs text-zinc-400">{item.buyer_email || ''}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-mono text-zinc-600">
                            {item.buyer_id || item.user_id || ''}
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm text-zinc-600">
                            <div>{item.buyer_phone_number || '—'}</div>
                            <div className="mt-0.5 text-xs text-zinc-400">{item.buyer_email || ''}</div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <div className="flex flex-wrap gap-2">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                                  isEmailVerified
                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                    : 'border-zinc-200 bg-zinc-100 text-zinc-500'
                                }`}
                              >
                                {isEmailVerified ? <CheckCircle className="h-3.5 w-3.5 text-emerald-600" /> : <XCircle className="h-3.5 w-3.5 text-zinc-400" />}
                                Email {isEmailVerified ? 'Verified' : 'Pending'}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                                  isPhoneVerified
                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                    : 'border-zinc-200 bg-zinc-100 text-zinc-500'
                                }`}
                              >
                                {isPhoneVerified ? <CheckCircle className="h-3.5 w-3.5 text-emerald-600" /> : <XCircle className="h-3.5 w-3.5 text-zinc-400" />}
                                Phone {isPhoneVerified ? 'Verified' : 'Pending'}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm text-zinc-700 whitespace-nowrap">
                            <div className="font-medium text-zinc-900">{joined.dateStr}</div>
                            {joined.timeStr ? <div className="mt-0.5 text-[11px] text-zinc-400">{joined.timeStr}</div> : null}
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-right" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center justify-end">
                              <button
                                type="button"
                                title="View Buyer Details"
                                aria-label="View Buyer Details"
                                onClick={() => navigateToUserDetails(item)}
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
                              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-900 text-white font-bold shadow-xs shrink-0">
                                <Store className="h-4 w-4 text-white" />
                              </div>
                              <div className="min-w-0 max-w-[170px] sm:max-w-[220px]">
                                <p className="truncate text-sm font-semibold text-zinc-900">{item.seller_full_name || 'Seller'}</p>
                                <p className="truncate text-xs text-zinc-400">{item.seller_email || ''}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${
                                sellerTypeInfo.key === 'goods'
                                  ? 'border border-zinc-900 bg-zinc-900 text-white'
                                  : sellerTypeInfo.key === 'services'
                                  ? 'border border-zinc-300 bg-zinc-100 text-zinc-900'
                                  : 'border border-zinc-400 bg-zinc-200/90 text-zinc-900 font-bold'
                              }`}
                            >
                              {sellerTypeInfo.label}
                            </span>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm text-zinc-700">
                            <div className="font-semibold text-zinc-900">{item.shop_name || 'Registered Storefront'}</div>
                            <div className="mt-0.5 text-xs font-mono text-zinc-400">{item.seller_id || item.shop_id || ''}</div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm text-zinc-600">
                            <div>{categoriesText}</div>
                            <div className="mt-0.5 text-xs text-zinc-400 capitalize">{sellerTypeInfo.label}</div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4">
                            <div className="flex flex-wrap gap-2">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                                  isEmailVerified
                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                    : 'border-zinc-200 bg-zinc-100 text-zinc-500'
                                }`}
                              >
                                {isEmailVerified ? <CheckCircle className="h-3.5 w-3.5 text-emerald-600" /> : <XCircle className="h-3.5 w-3.5 text-zinc-400" />}
                                Email {isEmailVerified ? 'Verified' : 'Pending'}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                                  isPhoneVerified
                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                    : 'border-zinc-200 bg-zinc-100 text-zinc-500'
                                }`}
                              >
                                {isPhoneVerified ? <CheckCircle className="h-3.5 w-3.5 text-emerald-600" /> : <XCircle className="h-3.5 w-3.5 text-zinc-400" />}
                                Phone {isPhoneVerified ? 'Verified' : 'Pending'}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm text-zinc-700 whitespace-nowrap">
                            <div className="font-medium text-zinc-900">{joined.dateStr}</div>
                            {joined.timeStr ? <div className="mt-0.5 text-[11px] text-zinc-400">{joined.timeStr}</div> : null}
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-right" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center justify-end">
                              <button
                                type="button"
                                title="View Seller Details"
                                aria-label="View Seller Details"
                                onClick={() => navigateToUserDetails(item)}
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
                  <td className="p-0" colSpan={scope === 'users' ? 8 : isBuyerScope ? 6 : 7}>
                    <EmptyState
                      icon={scope === 'sellers' ? Store : scope === 'buyers' ? ShoppingBag : Users}
                      title={`No ${scope} found`}
                      description={searchTerm ? `No ${scope} match your current search query or filter.` : `No registered ${scope} accounts exist yet.`}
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
