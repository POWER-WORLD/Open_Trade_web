"use client";

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Ban,
  CheckCircle,
  Eye,
  Filter,
  Power,
  RefreshCw,
  Search,
  ShieldAlert,
  ShoppingBag,
  Store,
  Trash2,
  Truck,
  UserCog,
  Users,
  X,
  XCircle,
} from 'lucide-react';

export type DirectoryScope = 'users' | 'buyers' | 'sellers';

export type SellerTypeKey = 'goods' | 'services' | 'hybrid_seller';
export type UserRoleFilterKey = 'all' | 'sellers' | 'buyers' | 'delivery' | 'service';
export type StatusFilterKey = 'all' | 'active' | 'inactive' | 'suspended';

export const SELLER_TYPE_DISPLAY: Record<SellerTypeKey, string> = {
  goods: 'Goods seller',
  services: 'Services seller',
  hybrid_seller: 'Hybrid seller',
};

export type DirectoryRecord = {
  record_type?: 'buyer' | 'seller' | 'delivery' | 'service';
  account_type?: 'buyer' | 'seller' | 'delivery_agent' | 'service_executor';
  recordType?: string;
  accountType?: string;

  user_id?: string;
  userId?: string;

  buyer_id?: string;
  buyerId?: string;
  buyer_full_name?: string;
  buyer_email?: string;
  buyer_phone_number?: string;
  buyer_email_verified?: boolean;
  buyer_phone_verified?: boolean;
  buyer_account_status?: string;
  buyer_created_at?: string;
  buyer_updated_at?: string;

  seller_id?: string;
  sellerId?: string;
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
  shopId?: string;
  shop_name?: string;
  shopName?: string;
  shop_status?: string;
  shop_type?: string;
  shopType?: string;
  categories?: string[];
  subcategories?: string[];
  shop_categories?: string[];
  shop_subcategories?: string[];

  delivery_id?: string;
  delivery_full_name?: string;
  delivery_email?: string;
  delivery_phone_number?: string;
  delivery_status?: string;
  delivery_created_at?: string;
  delivery_updated_at?: string;
  delivery_email_verified?: boolean;
  delivery_phone_verified?: boolean;

  provider_id?: string;
  provider_name?: string;
  provider_email?: string;
  provider_phone_number?: string;
  provider_status?: string;
  provider_created_at?: string;
  provider_updated_at?: string;
  provider_email_verified?: boolean;
  provider_phone_verified?: boolean;

  // Fallbacks
  fullName?: string;
  email?: string;
  phone?: string;
  account_status?: string;
  status?: string;
  created_at?: string;
  updated_at?: string;
  createdAt?: string;
  updatedAt?: string;
};

const SCOPE_META: Record<DirectoryScope, { title: string; subtitle: string; endpoint: string }> = {
  users: {
    title: 'All Users',
    subtitle: 'Every registered seller, buyer, and service partner across the marketplace.',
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
    item.recordType === 'seller' ||
    Boolean(item.seller_id || item.sellerId || item.shop_id || item.shopId)
  );
}

export function isBuyerItem(item: Partial<DirectoryRecord>): boolean {
  return (
    item.record_type === 'buyer' ||
    item.account_type === 'buyer' ||
    item.recordType === 'buyer' ||
    (Boolean(item.buyer_id || item.buyerId) && !isSellerItem(item))
  );
}

export function isDeliveryItem(item: Partial<DirectoryRecord>): boolean {
  return (
    item.record_type === 'delivery' ||
    item.account_type === 'delivery_agent' ||
    item.recordType === 'delivery' ||
    Boolean(item.delivery_id)
  );
}

export function isServiceItem(item: Partial<DirectoryRecord>): boolean {
  return (
    item.record_type === 'service' ||
    item.account_type === 'service_executor' ||
    item.recordType === 'service' ||
    Boolean(item.provider_id)
  );
}

export function normalizeSellerType(item: Partial<DirectoryRecord>): { key: SellerTypeKey; label: string } {
  const rawType = String(item.shop_type || item.shopType || 'goods').toLowerCase().trim();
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
    item.delivery_created_at ||
    item.provider_created_at ||
    item.created_at ||
    item.createdAt;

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

export function AdminDirectoryPage({ scope }: { scope: DirectoryScope }) {
  const meta = SCOPE_META[scope];
  const [items, setItems] = useState<DirectoryRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<UserRoleFilterKey>('all');
  const [sellerTypeFilter, setSellerTypeFilter] = useState<'all' | SellerTypeKey>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilterKey>('all');
  const [actionStatusId, setActionStatusId] = useState<string | null>(null);
  const [statusActionMessage, setStatusActionMessage] = useState<string | null>(null);
  const [statusActionError, setStatusActionError] = useState<string | null>(null);
  const router = useRouter();
  const [reloadToken, setReloadToken] = useState(0);
  const [actionNotification, setActionNotification] = useState<string | null>(null);

  const isUsersScope = scope === 'users';
  const isBuyerScope = scope === 'buyers';
  const isSellerScope = scope === 'sellers';

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.get('deleted') === '1') {
        setActionNotification('User account was successfully deleted.');
        window.history.replaceState({}, '', window.location.pathname);
      }
    }
  }, []);

  const navigateToUserDetails = (item: DirectoryRecord) => {
    const isSeller = isSellerItem(item);
    const isBuyer = isBuyerItem(item);
    const isDelivery = isDeliveryItem(item);
    const isService = isServiceItem(item);

    const targetId = isSeller
      ? (item.seller_id || item.sellerId || item.user_id || item.userId || item.shop_id || '')
      : isDelivery
      ? (item.delivery_id || item.user_id || '')
      : isService
      ? (item.provider_id || item.user_id || '')
      : (item.buyer_id || item.buyerId || item.user_id || item.userId || '');

    const role = isSeller ? 'seller' : isDelivery ? 'delivery' : isService ? 'service' : 'buyer';

    if (targetId) {
      router.push(`/users/${encodeURIComponent(targetId)}?type=${role}`);
    }
  };

  const handleToggleStatus = async (item: DirectoryRecord) => {
    const isSeller = isSellerItem(item);
    const isBuyer = isBuyerItem(item);
    const isDelivery = isDeliveryItem(item);
    const isService = isServiceItem(item);

    const recordType = isSeller ? 'seller' : isBuyer ? 'buyer' : isDelivery ? 'delivery' : isService ? 'service' : 'user';
    const targetId = isSeller
      ? (item.seller_id || item.sellerId || item.user_id || item.userId || item.shop_id || '')
      : isDelivery
      ? (item.delivery_id || item.user_id || '')
      : isService
      ? (item.provider_id || item.user_id || '')
      : (item.buyer_id || item.buyerId || item.user_id || item.userId || '');

    const currentStatus = String(
      item.seller_account_status ||
      item.buyer_account_status ||
      item.delivery_status ||
      item.provider_status ||
      item.shop_status ||
      'active'
    ).toLowerCase();

    const nextStatus = currentStatus === 'active' ? 'inactive' : 'active';

    setActionStatusId(targetId);
    setStatusActionMessage(null);
    setStatusActionError(null);

    try {
      const response = await fetch(`/api/admin/users/${encodeURIComponent(targetId)}/status?type=${recordType}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: nextStatus,
          reason: `Admin quick toggled status to ${nextStatus}`,
          record_type: recordType,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || data?.message || 'Failed to update status.');
      }

      setStatusActionMessage(`Account ${targetId} status updated to ${nextStatus.toUpperCase()}`);
      setTimeout(() => setStatusActionMessage(null), 4000);
      setReloadToken((prev) => prev + 1);
    } catch (err: any) {
      setStatusActionError(err?.message || 'Error updating status.');
      setTimeout(() => setStatusActionError(null), 4000);
    } finally {
      setActionStatusId(null);
    }
  };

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

  const userRoleCounts = useMemo(() => {
    const counts = {
      all: items.length,
      sellers: 0,
      buyers: 0,
      delivery: 0,
      service: 0,
    };

    items.forEach((item) => {
      if (isSellerItem(item)) {
        counts.sellers += 1;
      } else if (isBuyerItem(item)) {
        counts.buyers += 1;
      } else if (isDeliveryItem(item)) {
        counts.delivery += 1;
      } else if (isServiceItem(item)) {
        counts.service += 1;
      } else {
        counts.buyers += 1;
      }
    });

    return counts;
  }, [items]);

  const sellerTypeCounts = useMemo(() => {
    const counts = { all: 0, goods: 0, services: 0, hybrid_seller: 0 };
    items.forEach((item) => {
      if (isSellerItem(item)) {
        counts.all += 1;
        const typeInfo = normalizeSellerType(item);
        counts[typeInfo.key] += 1;
      }
    });
    return counts;
  }, [items]);

  const statusCounts = useMemo(() => {
    let active = 0;
    let inactive = 0;
    let suspended = 0;

    items.forEach((item) => {
      const st = String(
        item.seller_account_status ||
        item.buyer_account_status ||
        item.delivery_status ||
        item.provider_status ||
        item.shop_status ||
        'active'
      ).toLowerCase();

      if (st === 'active') active += 1;
      else if (['inactive', 'deactivated', 'draft'].includes(st)) inactive += 1;
      else if (['suspended', 'banned', 'blocked'].includes(st)) suspended += 1;
      else inactive += 1;
    });

    return {
      all: items.length,
      active,
      inactive,
      suspended,
    };
  }, [items]);

  const visibleItems = useMemo(() => {
    let result = items;

    // Filter by role when in All Users scope
    if (isUsersScope && userRoleFilter !== 'all') {
      if (userRoleFilter === 'sellers') {
        result = result.filter(isSellerItem);
      } else if (userRoleFilter === 'buyers') {
        result = result.filter(isBuyerItem);
      } else if (userRoleFilter === 'delivery') {
        result = result.filter(isDeliveryItem);
      } else if (userRoleFilter === 'service') {
        result = result.filter(isServiceItem);
      }
    }

    // Filter by seller type (goods/services/hybrid)
    if ((isSellerScope || (isUsersScope && userRoleFilter === 'sellers')) && sellerTypeFilter !== 'all') {
      result = result.filter((item) => normalizeSellerType(item).key === sellerTypeFilter);
    }

    // Filter by account status
    if (statusFilter !== 'all') {
      result = result.filter((item) => {
        const itemStatus = String(
          item.seller_account_status ||
          item.buyer_account_status ||
          item.delivery_status ||
          item.provider_status ||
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

    const normalizedSearch = searchTerm.trim().toLowerCase();
    if (!normalizedSearch) {
      return result;
    }

    return result.filter((item) => {
      const typeInfo = normalizeSellerType(item);
      const joined = formatJoinedDate(item);
      const categories = item.shop_categories || item.categories || [];
      const subcategories = item.shop_subcategories || item.subcategories || [];

      const searchableText = [
        item.buyer_full_name,
        item.seller_full_name,
        item.fullName,
        item.delivery_full_name,
        item.provider_name,
        item.buyer_email,
        item.seller_email,
        item.email,
        item.delivery_email,
        item.provider_email,
        item.buyer_phone_number,
        item.seller_phone_number,
        item.phone,
        item.delivery_phone_number,
        item.provider_phone_number,
        item.buyer_id,
        item.buyerId,
        item.seller_id,
        item.sellerId,
        item.user_id,
        item.userId,
        item.delivery_id,
        item.provider_id,
        item.shop_name,
        item.shopName,
        typeInfo.label,
        typeInfo.key,
        joined.dateStr,
        ...categories,
        ...subcategories,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return searchableText.includes(normalizedSearch);
    });
  }, [items, isUsersScope, isSellerScope, userRoleFilter, sellerTypeFilter, searchTerm]);

  return (
    <div className="space-y-4 sm:space-y-6 animate-fade-in">
      {/* Header Bar */}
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

          {(isSellerScope || (isUsersScope && userRoleFilter === 'sellers')) ? (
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
            }}
            className="flex flex-1 sm:flex-none items-center justify-center gap-1.5 sm:gap-2 rounded-xl border border-zinc-200 bg-white px-3 sm:px-4 py-2 text-[13px] sm:text-sm font-medium text-zinc-700 transition-all hover:bg-zinc-100 hover:text-zinc-900 shadow-xs cursor-pointer"
          >
            <Filter className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            Clear
          </button>
        </div>
      </div>

      {/* Notifications */}
      {statusActionMessage && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs sm:text-sm text-emerald-900 animate-fade-in shadow-xs">
          <div className="flex items-center gap-2">
            <CheckCircle className="h-4 w-4 text-emerald-600 shrink-0" />
            <span className="font-medium">{statusActionMessage}</span>
          </div>
          <button onClick={() => setStatusActionMessage(null)} className="text-emerald-700 hover:text-emerald-950">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {statusActionError && (
        <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm text-red-900 animate-fade-in shadow-xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
            <span className="font-medium">{statusActionError}</span>
          </div>
          <button onClick={() => setStatusActionError(null)} className="text-red-700 hover:text-red-950">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Role Filter Tabs for "All Users" scope */}
      {isUsersScope && (
        <div className="flex flex-wrap items-center gap-2 border-b border-zinc-200 pb-3">
          <button
            type="button"
            onClick={() => {
              setUserRoleFilter('all');
              setSellerTypeFilter('all');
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

          {userRoleCounts.delivery > 0 && (
            <button
              type="button"
              onClick={() => setUserRoleFilter('delivery')}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                userRoleFilter === 'delivery'
                  ? 'bg-zinc-900 text-white shadow-xs'
                  : 'border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100'
              }`}
            >
              <Truck className="h-3.5 w-3.5" />
              <span>Delivery Agents</span>
              <span className="rounded-full px-1.5 py-0.5 text-[10px] bg-zinc-100 text-zinc-600">
                {userRoleCounts.delivery}
              </span>
            </button>
          )}

          {userRoleCounts.service > 0 && (
            <button
              type="button"
              onClick={() => setUserRoleFilter('service')}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                userRoleFilter === 'service'
                  ? 'bg-zinc-900 text-white shadow-xs'
                  : 'border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100'
              }`}
            >
              <UserCog className="h-3.5 w-3.5" />
              <span>Service Executors</span>
              <span className="rounded-full px-1.5 py-0.5 text-[10px] bg-zinc-100 text-zinc-600">
                {userRoleCounts.service}
              </span>
            </button>
          )}
        </div>
      )}

      {/* Seller Type Pills (if Seller scope OR Sellers role tab selected in All Users) */}
      {(isSellerScope || (isUsersScope && userRoleFilter === 'sellers')) && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-zinc-500 mr-1">Seller Specialization:</span>
          <button
            type="button"
            onClick={() => setSellerTypeFilter('all')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-all cursor-pointer ${
              sellerTypeFilter === 'all'
                ? 'bg-zinc-900 text-white shadow-xs'
                : 'border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50'
            }`}
          >
            <span>All Types</span>
            <span className={`text-[10px] ${sellerTypeFilter === 'all' ? 'text-zinc-300' : 'text-zinc-500'}`}>
              ({sellerTypeCounts.all})
            </span>
          </button>
          <button
            type="button"
            onClick={() => setSellerTypeFilter('goods')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-all cursor-pointer ${
              sellerTypeFilter === 'goods'
                ? 'bg-zinc-900 text-white shadow-xs'
                : 'border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50'
            }`}
          >
            <span>Goods seller</span>
            <span className={`text-[10px] ${sellerTypeFilter === 'goods' ? 'text-zinc-300' : 'text-zinc-500'}`}>
              ({sellerTypeCounts.goods})
            </span>
          </button>
          <button
            type="button"
            onClick={() => setSellerTypeFilter('services')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-all cursor-pointer ${
              sellerTypeFilter === 'services'
                ? 'bg-zinc-900 text-white shadow-xs'
                : 'border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50'
            }`}
          >
            <span>Services seller</span>
            <span className={`text-[10px] ${sellerTypeFilter === 'services' ? 'text-zinc-300' : 'text-zinc-500'}`}>
              ({sellerTypeCounts.services})
            </span>
          </button>
          <button
            type="button"
            onClick={() => setSellerTypeFilter('hybrid_seller')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-all cursor-pointer ${
              sellerTypeFilter === 'hybrid_seller'
                ? 'bg-zinc-900 text-white shadow-xs'
                : 'border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50'
            }`}
          >
            <span>Hybrid seller</span>
            <span className={`text-[10px] ${sellerTypeFilter === 'hybrid_seller' ? 'text-zinc-300' : 'text-zinc-500'}`}>
              ({sellerTypeCounts.hybrid_seller})
            </span>
          </button>
        </div>
      )}

      {/* Account Status Filter Pills */}
      <div className="flex flex-wrap items-center gap-2 pt-1 border-b border-zinc-100 pb-3">
        <span className="text-xs font-semibold text-zinc-500 mr-1 flex items-center gap-1">
          <Filter className="h-3 w-3" />
          Status:
        </span>
        <button
          type="button"
          onClick={() => setStatusFilter('all')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-all cursor-pointer ${
            statusFilter === 'all'
              ? 'bg-zinc-900 text-white shadow-xs'
              : 'border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100'
          }`}
        >
          <span>All Statuses</span>
          <span className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${statusFilter === 'all' ? 'bg-zinc-800 text-zinc-200' : 'bg-zinc-100 text-zinc-600'}`}>
            {statusCounts.all}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('active')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-all cursor-pointer ${
            statusFilter === 'active'
              ? 'bg-emerald-700 text-white shadow-xs'
              : 'border border-emerald-200 bg-emerald-50/60 text-emerald-800 hover:bg-emerald-100'
          }`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          <span>Active</span>
          <span className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${statusFilter === 'active' ? 'bg-emerald-800 text-white' : 'bg-emerald-100 text-emerald-800'}`}>
            {statusCounts.active}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('inactive')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-all cursor-pointer ${
            statusFilter === 'inactive'
              ? 'bg-zinc-700 text-white shadow-xs'
              : 'border border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100'
          }`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-zinc-400" />
          <span>Inactive / Deactivated</span>
          <span className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${statusFilter === 'inactive' ? 'bg-zinc-800 text-white' : 'bg-zinc-200 text-zinc-700'}`}>
            {statusCounts.inactive}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('suspended')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-all cursor-pointer ${
            statusFilter === 'suspended'
              ? 'bg-amber-700 text-white shadow-xs'
              : 'border border-amber-200 bg-amber-50/60 text-amber-800 hover:bg-amber-100'
          }`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
          <span>Suspended / Banned</span>
          <span className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${statusFilter === 'suspended' ? 'bg-amber-800 text-white' : 'bg-amber-100 text-amber-800'}`}>
            {statusCounts.suspended}
          </span>
        </button>
      </div>

      {actionNotification ? (
        <div className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 animate-fade-in shadow-xs">
          <div className="flex items-center gap-2.5">
            <CheckCircle className="h-4 w-4 text-emerald-600 shrink-0" />
            <span className="font-semibold">{actionNotification}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionNotification(null)}
            className="text-emerald-700 hover:text-emerald-950 font-medium text-xs cursor-pointer"
          >
            Dismiss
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
                <tr>
                  <td className="px-6 py-12 text-center text-sm text-zinc-400" colSpan={7}>
                    <div className="flex items-center justify-center gap-2">
                      <RefreshCw className="h-4 w-4 animate-spin text-zinc-900" />
                      Loading {scope}...
                    </div>
                  </td>
                </tr>
              ) : visibleItems.length > 0 ? (
                visibleItems.map((item) => {
                  const isSeller = isSellerItem(item);
                  const isBuyer = isBuyerItem(item);
                  const isDelivery = isDeliveryItem(item);
                  const isService = isServiceItem(item);

                  const displayName = isSeller
                    ? item.seller_full_name || item.fullName || 'Seller'
                    : isDelivery
                    ? item.delivery_full_name || 'Delivery Agent'
                    : isService
                    ? item.provider_name || 'Service Executor'
                    : item.buyer_full_name || item.fullName || 'Buyer';

                  const displayEmail = isSeller
                    ? item.seller_email || item.email || ''
                    : isDelivery
                    ? item.delivery_email || ''
                    : isService
                    ? item.provider_email || ''
                    : item.buyer_email || item.email || '';

                  const displayPhone = isSeller
                    ? item.seller_phone_number || item.phone || ''
                    : isDelivery
                    ? item.delivery_phone_number || ''
                    : isService
                    ? item.provider_phone_number || ''
                    : item.buyer_phone_number || item.phone || '';

                  const displayId = isSeller
                    ? item.seller_id || item.sellerId || item.user_id || item.userId || ''
                    : isDelivery
                    ? item.delivery_id || ''
                    : isService
                    ? item.provider_id || ''
                    : item.buyer_id || item.buyerId || item.user_id || item.userId || '';

                  const initials = displayName.charAt(0)?.toUpperCase() || (isSeller ? 'S' : 'B');
                  const sellerTypeInfo = normalizeSellerType(item);

                  const typeLabel = isSeller
                    ? sellerTypeInfo.label
                    : isDelivery
                    ? 'Delivery Agent'
                    : isService
                    ? 'Service Executor'
                    : 'Buyer';

                  const isEmailVerified = Boolean(
                    item.seller_email_verified ??
                    item.buyer_email_verified ??
                    item.delivery_email_verified ??
                    item.provider_email_verified
                  );

                  const isPhoneVerified = Boolean(
                    item.seller_phone_verified ??
                    item.buyer_phone_verified ??
                    item.delivery_phone_verified ??
                    item.provider_phone_verified
                  );

                  const categories = item.shop_categories || item.categories || [];
                  const categoriesText = summarizeCategories(categories);
                  const joined = formatJoinedDate(item);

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
                                {isSeller && (item.shop_name || item.shopName) && (
                                  <div className="flex items-center gap-1 mt-0.5 text-[11px] font-medium text-zinc-600 truncate">
                                    <Store className="h-3 w-3 shrink-0 text-zinc-500" />
                                    <span className="truncate">{item.shop_name || item.shopName}</span>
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
                            {(() => {
                              const rawStatus = String(
                                item.seller_account_status ||
                                item.buyer_account_status ||
                                item.delivery_status ||
                                item.provider_status ||
                                item.shop_status ||
                                'active'
                              ).toLowerCase();
                              return (
                                <span
                                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${
                                    rawStatus === 'active'
                                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                      : rawStatus === 'suspended'
                                      ? 'border-amber-200 bg-amber-50 text-amber-700'
                                      : 'border-zinc-200 bg-zinc-100 text-zinc-600'
                                  }`}
                                >
                                  <span className={`h-1.5 w-1.5 rounded-full ${rawStatus === 'active' ? 'bg-emerald-500' : rawStatus === 'suspended' ? 'bg-amber-500' : 'bg-zinc-400'}`} />
                                  {rawStatus}
                                </span>
                              );
                            })()}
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
                                {isEmailVerified ? (
                                  <CheckCircle className="h-3 w-3 text-emerald-600" />
                                ) : (
                                  <XCircle className="h-3 w-3 text-zinc-400" />
                                )}
                                Email
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                                  isPhoneVerified
                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                    : 'border-zinc-200 bg-zinc-100 text-zinc-500'
                                }`}
                              >
                                {isPhoneVerified ? (
                                  <CheckCircle className="h-3 w-3 text-emerald-600" />
                                ) : (
                                  <XCircle className="h-3 w-3 text-zinc-400" />
                                )}
                                Phone
                              </span>
                            </div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm text-zinc-700 whitespace-nowrap">
                            <div className="font-medium text-zinc-900">{joined.dateStr}</div>
                            {joined.timeStr ? (
                              <div className="mt-0.5 text-[11px] text-zinc-400">{joined.timeStr}</div>
                            ) : null}
                          </td>
                          <td
                            className="px-4 sm:px-6 py-3 sm:py-4 text-right"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="flex items-center justify-end gap-1.5 sm:gap-2">
                              {(() => {
                                const rawStatus = String(
                                  item.seller_account_status ||
                                  item.buyer_account_status ||
                                  item.delivery_status ||
                                  item.provider_status ||
                                  item.shop_status ||
                                  'active'
                                ).toLowerCase();
                                const isBusy = actionStatusId === displayId;
                                return (
                                  <button
                                    type="button"
                                    title={rawStatus === 'active' ? 'Deactivate this user' : 'Activate this user'}
                                    onClick={() => void handleToggleStatus(item)}
                                    disabled={isBusy}
                                    className={`rounded-lg p-1.5 transition-colors cursor-pointer ${
                                      rawStatus === 'active'
                                        ? 'text-amber-600 hover:bg-amber-50'
                                        : 'text-emerald-600 hover:bg-emerald-50'
                                    }`}
                                  >
                                    {isBusy ? (
                                      <RefreshCw className="h-4 w-4 animate-spin text-zinc-600" />
                                    ) : rawStatus === 'active' ? (
                                      <Ban className="h-4 w-4" />
                                    ) : (
                                      <CheckCircle className="h-4 w-4" />
                                    )}
                                  </button>
                                );
                              })()}

                              <button
                                type="button"
                                title="View User Details"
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
                                <p className="truncate text-sm font-semibold text-zinc-900">
                                  {item.buyer_full_name || item.fullName || 'Buyer'}
                                </p>
                                <p className="truncate text-xs text-zinc-400">
                                  {item.buyer_email || item.email || ''}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-mono text-zinc-600">
                            {item.buyer_id || item.buyerId || item.user_id || ''}
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm text-zinc-600">
                            <div>{item.buyer_phone_number || item.phone || '—'}</div>
                            <div className="mt-0.5 text-xs text-zinc-400">
                              {item.buyer_email || item.email || ''}
                            </div>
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
                                {isEmailVerified ? (
                                  <CheckCircle className="h-3.5 w-3.5 text-emerald-600" />
                                ) : (
                                  <XCircle className="h-3.5 w-3.5 text-zinc-400" />
                                )}
                                Email {isEmailVerified ? 'Verified' : 'Pending'}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                                  isPhoneVerified
                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                    : 'border-zinc-200 bg-zinc-100 text-zinc-500'
                                }`}
                              >
                                {isPhoneVerified ? (
                                  <CheckCircle className="h-3.5 w-3.5 text-emerald-600" />
                                ) : (
                                  <XCircle className="h-3.5 w-3.5 text-zinc-400" />
                                )}
                                Phone {isPhoneVerified ? 'Verified' : 'Pending'}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm text-zinc-700 whitespace-nowrap">
                            <div className="font-medium text-zinc-900">{joined.dateStr}</div>
                            {joined.timeStr ? (
                              <div className="mt-0.5 text-[11px] text-zinc-400">{joined.timeStr}</div>
                            ) : null}
                          </td>
                          <td
                            className="px-4 sm:px-6 py-3 sm:py-4 text-right"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="flex items-center justify-end gap-1.5 sm:gap-2">
                              {(() => {
                                const rawStatus = String(
                                  item.buyer_account_status ||
                                  item.account_status ||
                                  'active'
                                ).toLowerCase();
                                const isBusy = actionStatusId === (item.buyer_id || item.buyerId || item.user_id);
                                return (
                                  <button
                                    type="button"
                                    title={rawStatus === 'active' ? 'Deactivate this buyer' : 'Activate this buyer'}
                                    onClick={() => void handleToggleStatus(item)}
                                    disabled={isBusy}
                                    className={`rounded-lg p-1.5 transition-colors cursor-pointer ${
                                      rawStatus === 'active'
                                        ? 'text-amber-600 hover:bg-amber-50'
                                        : 'text-emerald-600 hover:bg-emerald-50'
                                    }`}
                                  >
                                    {isBusy ? (
                                      <RefreshCw className="h-4 w-4 animate-spin text-zinc-600" />
                                    ) : rawStatus === 'active' ? (
                                      <Ban className="h-4 w-4" />
                                    ) : (
                                      <CheckCircle className="h-4 w-4" />
                                    )}
                                  </button>
                                );
                              })()}

                              <button
                                type="button"
                                title="View Buyer Details"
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
                                <p className="truncate text-sm font-semibold text-zinc-900">
                                  {item.seller_full_name || item.fullName || 'Seller'}
                                </p>
                                <p className="truncate text-xs text-zinc-400">
                                  {item.seller_email || item.email || ''}
                                </p>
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
                            <div className="font-semibold text-zinc-900">
                              {item.shop_name || item.shopName || 'Registered Storefront'}
                            </div>
                            <div className="mt-0.5 text-xs font-mono text-zinc-400">
                              {item.seller_id || item.sellerId || item.shop_id || ''}
                            </div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm text-zinc-600">
                            <div>{categoriesText}</div>
                            <div className="mt-0.5 text-xs text-zinc-400 capitalize">
                              {sellerTypeInfo.label}
                            </div>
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
                                {isEmailVerified ? (
                                  <CheckCircle className="h-3.5 w-3.5 text-emerald-600" />
                                ) : (
                                  <XCircle className="h-3.5 w-3.5 text-zinc-400" />
                                )}
                                Email {isEmailVerified ? 'Verified' : 'Pending'}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                                  isPhoneVerified
                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                    : 'border-zinc-200 bg-zinc-100 text-zinc-500'
                                }`}
                              >
                                {isPhoneVerified ? (
                                  <CheckCircle className="h-3.5 w-3.5 text-emerald-600" />
                                ) : (
                                  <XCircle className="h-3.5 w-3.5 text-zinc-400" />
                                )}
                                Phone {isPhoneVerified ? 'Verified' : 'Pending'}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm text-zinc-700 whitespace-nowrap">
                            <div className="font-medium text-zinc-900">{joined.dateStr}</div>
                            {joined.timeStr ? (
                              <div className="mt-0.5 text-[11px] text-zinc-400">{joined.timeStr}</div>
                            ) : null}
                          </td>
                          <td
                            className="px-4 sm:px-6 py-3 sm:py-4 text-right"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="flex items-center justify-end gap-1.5 sm:gap-2">
                              {(() => {
                                const rawStatus = String(
                                  item.seller_account_status ||
                                  item.shop_status ||
                                  'active'
                                ).toLowerCase();
                                const isBusy = actionStatusId === (item.seller_id || item.sellerId || item.shop_id);
                                return (
                                  <button
                                    type="button"
                                    title={rawStatus === 'active' ? 'Deactivate this seller' : 'Activate this seller'}
                                    onClick={() => void handleToggleStatus(item)}
                                    disabled={isBusy}
                                    className={`rounded-lg p-1.5 transition-colors cursor-pointer ${
                                      rawStatus === 'active'
                                        ? 'text-amber-600 hover:bg-amber-50'
                                        : 'text-emerald-600 hover:bg-emerald-50'
                                    }`}
                                  >
                                    {isBusy ? (
                                      <RefreshCw className="h-4 w-4 animate-spin text-zinc-600" />
                                    ) : rawStatus === 'active' ? (
                                      <Ban className="h-4 w-4" />
                                    ) : (
                                      <CheckCircle className="h-4 w-4" />
                                    )}
                                  </button>
                                );
                              })()}

                              <button
                                type="button"
                                title="View Seller Details"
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
                  <td className="px-6 py-12 text-center text-sm text-zinc-500" colSpan={7}>
                    No {scope} found matching your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Footer Statistics */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-t border-zinc-200 bg-zinc-50/50 px-4 sm:px-6 py-3.5">
          <p className="text-[11px] sm:text-xs text-zinc-500">
            Showing {visibleItems.length} of {items.length} {scope}
          </p>
          <div className="flex items-center gap-4 text-[11px] sm:text-xs text-zinc-500">
            {isUsersScope && (
              <>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-zinc-900" />
                  Sellers: {userRoleCounts.sellers}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-blue-600" />
                  Buyers: {userRoleCounts.buyers}
                </span>
              </>
            )}
            <span>
              {scope === 'users'
                ? 'All registered buyer and seller accounts'
                : scope === 'buyers'
                ? 'Buyer registrations'
                : 'Seller registrations'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}