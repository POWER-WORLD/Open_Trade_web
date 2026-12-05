"use client";

import { use, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle,
  Copy,
  FileText,
  Mail,
  Package,
  Phone,
  RefreshCw,
  Save,
  ShoppingBag,
  Store,
  User,
  X,
} from 'lucide-react';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { DetailSkeleton } from '@/components/ui/LoadingSkeleton';
import { adminFetchJson } from '@/lib/adminClient';
import { formatTaxonomySlug, normalizeTaxonomyValues } from '@/utils/taxonomy';
import { UserProfileTab } from '@/components/users/UserProfileTab';
import { UserStorefrontTab } from '@/components/users/UserStorefrontTab';
import { UserOrdersTab } from '@/components/users/UserOrdersTab';
import { UserRawJsonTab } from '@/components/users/UserRawJsonTab';
import { DeleteUserModal, UserStatusModal } from '@/components/users/UserModals';
import type {
  AccountStatus,
  UpdateUserFieldFn,
  UserDetailTab,
  UserFormData,
  UserRecord,
  UserRole,
} from '@/components/users/types';

interface UserDetailPageProps {
  params: Promise<{ id: string }>;
}

interface UserApiPayload {
  user?: UserRecord;
  message?: string;
  error?: string;
}

const INITIAL_FORM_DATA: UserFormData = {
  fullName: '',
  email: '',
  phone: '',
  city: '',
  state: '',
  emailVerified: false,
  phoneVerified: false,
  accountStatus: 'active',
  verificationStatus: 'verified',
  shopName: '',
  shopType: 'goods',
  shopStatus: 'active',
  categories: [],
  subcategories: [],
  pendingCategoriesInput: '',
  pendingSubcategoriesInput: '',
};

function mapUserToFormData(user: UserRecord): UserFormData {
  const fullName = user.seller_full_name || user.buyer_full_name || user.fullName || '';
  const email = user.seller_email || user.buyer_email || user.email || '';
  const phone = user.seller_phone_number || user.buyer_phone_number || user.phone || '';
  const emailVerified = Boolean(
    user.seller_email_verified ?? user.buyer_email_verified ?? user.email_verified ?? user.emailVerified
  );
  const phoneVerified = Boolean(
    user.seller_phone_verified ?? user.buyer_phone_verified ?? user.phone_verified ?? user.phoneVerified
  );

  return {
    fullName,
    email,
    phone,
    city: user.city || '',
    state: user.state || '',
    emailVerified,
    phoneVerified,
    accountStatus: user.seller_account_status || user.buyer_account_status || user.account_status || 'active',
    verificationStatus: user.seller_verification_status || (emailVerified ? 'verified' : 'unverified'),
    shopName: user.shop_name || user.shopName || '',
    shopType: user.shop_type || user.shopType || 'goods',
    shopStatus: user.shop_status || 'active',
    categories: normalizeTaxonomyValues(user.categories),
    subcategories: normalizeTaxonomyValues(user.subcategories),
    pendingCategoriesInput: '',
    pendingSubcategoriesInput: '',
  };
}

function toAccountStatus(value: string): AccountStatus {
  if (value === 'active' || value === 'inactive' || value === 'suspended' || value === 'banned') {
    return value;
  }
  return 'active';
}

export default function UserDetailPage({ params }: UserDetailPageProps) {
  const { id } = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTypeHint = searchParams.get('type') || '';

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<UserDetailTab>('profile');

  // Delete modal state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmationText, setDeleteConfirmationText] = useState('');

  // Status governance modal state
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [targetStatus, setTargetStatus] = useState<AccountStatus>('inactive');
  const [statusReason, setStatusReason] = useState('');
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const [userData, setUserData] = useState<UserRecord | null>(null);
  const [formData, setFormData] = useState<UserFormData>(INITIAL_FORM_DATA);
  const [isDirty, setIsDirty] = useState(false);

  const fetchUser = useCallback(
    async (bypassCache = false, signal?: AbortSignal) => {
      setIsLoading(true);
      setError('');
      try {
        const typeQuery = initialTypeHint ? `?type=${encodeURIComponent(initialTypeHint)}` : '';
        const payload = await adminFetchJson<UserApiPayload | UserRecord>(
          `/api/admin/users/${encodeURIComponent(id)}${typeQuery}`,
          { bypassCache, signal }
        );
        if (signal?.aborted) return;

        const user: UserRecord =
          payload && typeof payload === 'object' && 'user' in payload && payload.user
            ? (payload.user as UserRecord)
            : (payload as UserRecord);

        setUserData(user);
        setFormData(mapUserToFormData(user));
        setIsDirty(false);
      } catch (err: unknown) {
        if (signal?.aborted) return;
        setError(err instanceof Error ? err.message : 'Error loading user.');
      } finally {
        if (!signal?.aborted) {
          setIsLoading(false);
        }
      }
    },
    [id, initialTypeHint]
  );

  useEffect(() => {
    const controller = new AbortController();

    async function loadInitialUser() {
      try {
        const typeQuery = initialTypeHint ? `?type=${encodeURIComponent(initialTypeHint)}` : '';
        const payload = await adminFetchJson<UserApiPayload | UserRecord>(
          `/api/admin/users/${encodeURIComponent(id)}${typeQuery}`,
          { signal: controller.signal }
        );
        if (controller.signal.aborted) return;

        const user: UserRecord =
          payload && typeof payload === 'object' && 'user' in payload && payload.user
            ? (payload.user as UserRecord)
            : (payload as UserRecord);

        setUserData(user);
        setFormData(mapUserToFormData(user));
        setIsDirty(false);
      } catch (err: unknown) {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : 'Error loading user.');
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadInitialUser();
    return () => controller.abort();
  }, [id, initialTypeHint]);

  const userRole: UserRole = useMemo(() => {
    if (!userData) return 'user';
    if (userData.record_type === 'seller' || Boolean(userData.seller_id) || Boolean(userData.shop_id)) return 'seller';
    if (userData.record_type === 'buyer' || Boolean(userData.buyer_id)) return 'buyer';
    return 'user';
  }, [userData]);

  const isSeller = userRole === 'seller';
  const isBuyer = userRole === 'buyer' || (!isSeller && userRole === 'user');

  const updateField: UpdateUserFieldFn = useCallback((field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setIsDirty(true);
    setSuccessMessage('');
  }, []);

  const appendTaxonomyEntries = useCallback(
    (
      targetField: 'categories' | 'subcategories',
      inputField: 'pendingCategoriesInput' | 'pendingSubcategoriesInput',
    ) => {
      const incoming = normalizeTaxonomyValues(formData[inputField])
        .map(formatTaxonomySlug)
        .filter(Boolean);
      if (incoming.length === 0) return;

      const merged = normalizeTaxonomyValues([...formData[targetField], ...incoming]);
      updateField(targetField, merged);
      updateField(inputField, '');
    },
    [formData, updateField]
  );

  const removeTaxonomyEntry = useCallback(
    (targetField: 'categories' | 'subcategories', valueToRemove: string) => {
      updateField(
        targetField,
        formData[targetField].filter((entry) => entry !== valueToRemove)
      );
    },
    [formData, updateField]
  );

  const handleAddCategories = () => appendTaxonomyEntries('categories', 'pendingCategoriesInput');
  const handleRemoveCategoriesValue = (valueToRemove: string) =>
    removeTaxonomyEntry('categories', valueToRemove);

  const handleAddSubcategories = () => appendTaxonomyEntries('subcategories', 'pendingSubcategoriesInput');
  const handleRemoveSubcategoriesValue = (valueToRemove: string) =>
    removeTaxonomyEntry('subcategories', valueToRemove);

  const handleSaveChanges = async () => {
    setIsSaving(true);
    setError('');
    setSuccessMessage('');

    try {
      const updatePayload: Record<string, unknown> = {
        record_type: userRole,
        full_name: formData.fullName,
        seller_full_name: formData.fullName,
        buyer_full_name: formData.fullName,
        email: formData.email,
        seller_email: formData.email,
        buyer_email: formData.email,
        phone: formData.phone,
        seller_phone_number: formData.phone,
        buyer_phone_number: formData.phone,
        city: formData.city,
        state: formData.state,
        email_verified: formData.emailVerified,
        phone_verified: formData.phoneVerified,
        account_status: formData.accountStatus,
        seller_account_status: formData.accountStatus,
        buyer_account_status: formData.accountStatus,
        seller_verification_status: formData.verificationStatus,
      };

      if (isSeller) {
        updatePayload.shop_name = formData.shopName;
        updatePayload.shop_type = formData.shopType;
        updatePayload.shop_status = formData.shopStatus;
        updatePayload.categories = normalizeTaxonomyValues(formData.categories, ['general']);
        updatePayload.subcategories = normalizeTaxonomyValues(formData.subcategories);
      }

      await adminFetchJson(`/api/admin/users/${encodeURIComponent(id)}?type=${userRole}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatePayload),
      });

      setSuccessMessage('User profile and operational records successfully updated.');
      setIsDirty(false);
      await fetchUser(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error saving user.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteUser = async () => {
    if (deleteConfirmationText.trim().toUpperCase() !== 'DELETE') {
      setError('Please type DELETE in all capitals to confirm deletion.');
      return;
    }

    setIsDeleting(true);
    setError('');

    try {
      await adminFetchJson(`/api/admin/users/${encodeURIComponent(id)}?type=${userRole}`, {
        method: 'DELETE',
      });

      router.push('/users?deleted=1');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error deleting user.');
      setIsDeleting(false);
      setShowDeleteModal(false);
    }
  };

  const handleApplyStatusChange = async (newStatus: AccountStatus, reason?: string) => {
    setIsUpdatingStatus(true);
    setError('');
    setSuccessMessage('');

    try {
      const payload = await adminFetchJson<UserApiPayload>(
        `/api/admin/users/${encodeURIComponent(id)}/status?type=${userRole}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            status: newStatus,
            reason: reason || `Admin updated status to ${newStatus}`,
            record_type: userRole,
          }),
        }
      );

      setFormData((prev) => ({
        ...prev,
        accountStatus: newStatus,
        shopStatus: newStatus === 'active' ? 'active' : 'inactive',
      }));

      setSuccessMessage(
        payload?.message ||
          `User account status successfully set to ${newStatus.toUpperCase()}. Associated permissions and operational visibility synchronized.`
      );
      setShowStatusModal(false);
      setStatusReason('');
      await fetchUser(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error updating status.');
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleCopy = useCallback((text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2000);
  }, []);

  const formattedJoinedDate = useMemo(() => {
    if (!userData) return { date: '—', time: '' };
    const raw = userData.buyer_created_at || userData.seller_created_at || userData.created_at || userData.createdAt;
    if (!raw) return { date: 'Recently joined', time: '' };
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return { date: 'Recently joined', time: '' };
    return {
      date: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      time: d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
    };
  }, [userData]);

  if (isLoading) {
    return (
      <div className="space-y-6 pb-12 animate-fade-in">
        <Breadcrumbs
          items={[
            { label: 'Users', href: '/users' },
            { label: isSeller ? 'Seller Account' : 'Buyer Account' },
            { label: id },
          ]}
        />
        <DetailSkeleton />
      </div>
    );
  }

  if (error && !userData) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 py-12">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-900 shadow-xs">
          <div className="flex items-center gap-3">
            <AlertCircle className="h-6 w-6 text-red-600" />
            <h2 className="text-lg font-bold">User Not Found</h2>
          </div>
          <p className="mt-2 text-sm text-red-700">{error}</p>
          <div className="mt-4 flex gap-3">
            <Link
              href="/users"
              className="inline-flex items-center gap-2 rounded-xl bg-red-900 px-4 py-2 text-xs font-semibold text-white transition-all hover:bg-red-800"
            >
              <ArrowLeft className="h-4 w-4" />
              Return to Users Directory
            </Link>
            <button
              onClick={() => void fetchUser(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-red-300 bg-white px-4 py-2 text-xs font-semibold text-red-900 hover:bg-red-50"
            >
              <RefreshCw className="h-4 w-4" />
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12 animate-fade-in">
      {/* Top Breadcrumb & Action Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-zinc-200 pb-4">
        <Breadcrumbs
          items={[
            { label: 'Users', href: '/users' },
            { label: isSeller ? 'Seller Account' : 'Buyer Account' },
            { label: id },
          ]}
        />

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void fetchUser(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 shadow-xs cursor-pointer transition-colors"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>

          <button
            type="button"
            onClick={() => void handleSaveChanges()}
            disabled={isSaving || !isDirty}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white transition-all shadow-xs cursor-pointer ${
              isDirty ? 'bg-zinc-900 hover:bg-zinc-800' : 'bg-zinc-400 opacity-60 cursor-not-allowed'
            }`}
          >
            {isSaving ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            {isSaving ? 'Saving Changes...' : 'Save Changes'}
          </button>
        </div>
      </div>

      {/* Notifications */}
      {successMessage && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs sm:text-sm text-emerald-900 animate-fade-in shadow-xs">
          <div className="flex items-center gap-2.5">
            <CheckCircle className="h-4 w-4 text-emerald-600 shrink-0" />
            <span className="font-medium">{successMessage}</span>
          </div>
          <button onClick={() => setSuccessMessage('')} className="text-emerald-700 hover:text-emerald-950">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm text-red-900 animate-fade-in shadow-xs">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
            <span className="font-medium">{error}</span>
          </div>
          <button onClick={() => setError('')} className="text-red-700 hover:text-red-950">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Hero Profile Overview Card */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div
              className={`flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-2xl font-bold text-xl text-white shadow-xs shrink-0 ${
                isSeller ? 'bg-zinc-900' : 'bg-blue-600'
              }`}
            >
              {isSeller ? <Store className="h-7 w-7 text-white" /> : <ShoppingBag className="h-7 w-7 text-white" />}
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900">
                  {formData.fullName || 'Unnamed Account'}
                </h1>
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    isSeller
                      ? 'border border-zinc-900 bg-zinc-900 text-white'
                      : 'border border-blue-200 bg-blue-50 text-blue-800'
                  }`}
                >
                  {isSeller
                    ? formData.shopType === 'services'
                      ? 'Services Seller'
                      : formData.shopType === 'hybrid_seller'
                      ? 'Hybrid Seller'
                      : 'Goods Seller'
                    : 'Buyer Account'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setTargetStatus(toAccountStatus(formData.accountStatus));
                    setShowStatusModal(true);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize cursor-pointer transition-all hover:ring-2 hover:ring-offset-1 ${
                    formData.accountStatus === 'active'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:ring-emerald-400'
                      : formData.accountStatus === 'suspended'
                      ? 'border-amber-200 bg-amber-50 text-amber-700 hover:ring-amber-400'
                      : 'border-zinc-200 bg-zinc-100 text-zinc-600 hover:ring-zinc-400'
                  }`}
                  title="Click to manage account status and platform permissions"
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      formData.accountStatus === 'active'
                        ? 'bg-emerald-500'
                        : formData.accountStatus === 'suspended'
                        ? 'bg-amber-500'
                        : 'bg-zinc-400'
                    }`}
                  />
                  <span>{formData.accountStatus}</span>
                  <span className="text-[10px] text-zinc-400 underline ml-0.5 font-normal">Manage</span>
                </button>
              </div>

              <p className="text-xs sm:text-sm text-zinc-500 flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-zinc-400" />
                <span>{formData.email || 'No email registered'}</span>
                {formData.phone && (
                  <>
                    <span className="text-zinc-300">•</span>
                    <Phone className="h-3.5 w-3.5 text-zinc-400" />
                    <span>{formData.phone}</span>
                  </>
                )}
              </p>

              {isSeller && formData.shopName && (
                <div className="flex items-center gap-1.5 pt-1 text-xs font-medium text-zinc-700">
                  <Store className="h-3.5 w-3.5 text-zinc-500" />
                  <span>Storefront:</span>
                  <span className="font-semibold text-zinc-900">{formData.shopName}</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap sm:flex-col sm:items-end gap-3 text-xs border-t sm:border-t-0 pt-3 sm:pt-0 border-zinc-100 text-zinc-500">
            <div className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-zinc-400" />
              <span>Registered:</span>
              <span className="font-semibold text-zinc-800">{formattedJoinedDate.date}</span>
              {formattedJoinedDate.time && <span className="text-zinc-400 text-[11px]">({formattedJoinedDate.time})</span>}
            </div>

            <div className="flex items-center gap-1.5 font-mono text-xs">
              <span className="text-zinc-400 font-sans">Identifier:</span>
              <span className="bg-zinc-100 px-2 py-0.5 rounded-md font-semibold text-zinc-800">{id}</span>
              <button
                type="button"
                onClick={() => handleCopy(id, 'hero_id')}
                className="text-zinc-400 hover:text-zinc-800 transition-colors cursor-pointer"
                title="Copy Identifier"
              >
                {copiedField === 'hero_id' ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="border-b border-zinc-200">
        <nav className="flex space-x-6 overflow-x-auto text-xs sm:text-sm font-medium">
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`flex items-center gap-2 pb-3.5 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'profile' ? 'border-zinc-900 text-zinc-900 font-semibold' : 'border-transparent text-zinc-500 hover:text-zinc-800'
            }`}
          >
            <User className="h-4 w-4" />
            Profile & Security
          </button>

          {isSeller && (
            <button
              type="button"
              onClick={() => setActiveTab('storefront')}
              className={`flex items-center gap-2 pb-3.5 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'storefront' ? 'border-zinc-900 text-zinc-900 font-semibold' : 'border-transparent text-zinc-500 hover:text-zinc-800'
              }`}
            >
              <Store className="h-4 w-4" />
              Storefront & Taxonomy
            </button>
          )}

          {(isBuyer || isSeller) && (
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className={`flex items-center gap-2 pb-3.5 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'orders' ? 'border-zinc-900 text-zinc-900 font-semibold' : 'border-transparent text-zinc-500 hover:text-zinc-800'
              }`}
            >
              <Package className="h-4 w-4" />
              {isBuyer ? 'Addresses & Orders' : 'Orders & Transactions'}
            </button>
          )}

          <button
            type="button"
            onClick={() => setActiveTab('raw')}
            className={`flex items-center gap-2 pb-3.5 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'raw' ? 'border-zinc-900 text-zinc-900 font-semibold' : 'border-transparent text-zinc-500 hover:text-zinc-800'
            }`}
          >
            <FileText className="h-4 w-4" />
            Raw System Metadata
          </button>
        </nav>
      </div>

      {activeTab === 'profile' && (
        <UserProfileTab
          userData={userData}
          formData={formData}
          userRole={userRole}
          isSeller={isSeller}
          copiedField={copiedField}
          onUpdateField={updateField}
          onCopy={handleCopy}
          onOpenDeleteModal={() => setShowDeleteModal(true)}
        />
      )}

      {activeTab === 'storefront' && isSeller && (
        <UserStorefrontTab
          formData={formData}
          onUpdateField={updateField}
          onAddCategories={handleAddCategories}
          onRemoveCategoriesValue={handleRemoveCategoriesValue}
          onAddSubcategories={handleAddSubcategories}
          onRemoveSubcategoriesValue={handleRemoveSubcategoriesValue}
        />
      )}

      {activeTab === 'orders' && (
        <UserOrdersTab
          isBuyer={isBuyer}
          addresses={userData?.addresses}
          orders={userData?.orders}
        />
      )}

      {activeTab === 'raw' && (
        <UserRawJsonTab
          userData={userData}
          copiedField={copiedField}
          onCopy={handleCopy}
        />
      )}

      <DeleteUserModal
        open={showDeleteModal}
        userId={id}
        fullName={formData.fullName}
        confirmationText={deleteConfirmationText}
        isDeleting={isDeleting}
        onChangeConfirmationText={setDeleteConfirmationText}
        onClose={() => {
          setShowDeleteModal(false);
          setDeleteConfirmationText('');
        }}
        onConfirmDelete={() => void handleDeleteUser()}
      />

      <UserStatusModal
        open={showStatusModal}
        userId={id}
        fullName={formData.fullName}
        userRole={userRole}
        isSeller={isSeller}
        targetStatus={targetStatus}
        statusReason={statusReason}
        isUpdatingStatus={isUpdatingStatus}
        onSelectStatus={setTargetStatus}
        onChangeReason={setStatusReason}
        onClose={() => setShowStatusModal(false)}
        onConfirm={() => void handleApplyStatusChange(targetStatus, statusReason)}
      />
    </div>
  );
}
