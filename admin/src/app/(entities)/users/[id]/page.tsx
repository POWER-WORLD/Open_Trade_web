"use client";

import { use, useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Ban,
  Calendar,
  Check,
  CheckCircle,
  CheckSquare,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  FileText,
  Info,
  Lock,
  Mail,
  MapPin,
  Package,
  Phone,
  Plus,
  Power,
  RefreshCw,
  Save,
  Shield,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Store,
  Tag,
  Trash2,
  Truck,
  Unlock,
  User,
  UserCheck,
  UserCog,
  Users,
  X,
  XCircle,
} from 'lucide-react';

interface UserDetailPageProps {
  params: Promise<{ id: string }>;
}

interface PermissionRule {
  title: string;
  desc: string;
}

function getUserPermissionMatrix(role: string, currentStatus: string): {
  allowed: PermissionRule[];
  restricted: PermissionRule[];
  summary: string;
} {
  const isActive = currentStatus === 'active';

  if (role === 'seller') {
    return {
      summary: isActive
        ? 'Seller is active. Storefront is published and catalog listings are discoverable.'
        : 'Seller is deactivated/suspended. Storefront and listings are hidden, and portal login is blocked.',
      allowed: isActive
        ? [
            { title: 'Seller Portal Login', desc: 'Can authenticate to Seller1 dashboard and manage business operations.' },
            { title: 'Catalog & Storefront Visibility', desc: 'Shop and all published products/services appear in buyer search and category feeds.' },
            { title: 'Inventory & Listings Management', desc: 'Can create, update, price, and publish new products and service packages.' },
            { title: 'Receive & Fulfill Customer Orders', desc: 'Can receive new customer orders, dispatch parcels, and process merchant payouts.' },
          ]
        : [
            { title: 'Data Audit & Record Retention', desc: 'Past order history and completed transactions remain stored for accounting compliance.' },
            { title: 'Administrative Reinstatement', desc: 'Account can be reactivated by marketplace administration at any time.' },
          ],
      restricted: isActive
        ? [
            { title: 'No Administrative Restrictions', desc: 'Operating with full standard merchant credentials.' },
          ]
        : [
            { title: 'Seller Portal Access Blocked', desc: 'Sign-in attempts are rejected with HTTP 403 Forbidden.' },
            { title: 'Storefront Hidden from Marketplace', desc: 'Shop storefront status is marked inactive; public storefront URL is disabled.' },
            { title: 'Catalog Listings Suppressed', desc: 'All associated products and service packages are hidden from buyer catalog search.' },
            { title: 'Listing Creation & Editing Blocked', desc: 'Attempts to add new products or services are rejected with HTTP 403.' },
            { title: 'Incoming Orders Paused', desc: 'Buyers cannot add seller items to cart or checkout orders from this shop.' },
          ],
    };
  }

  if (role === 'buyer') {
    return {
      summary: isActive
        ? 'Buyer is active. Can freely browse, add items to cart, checkout orders, and book services.'
        : 'Buyer is deactivated/suspended. Marketplace login, cart checkout, and service booking are blocked.',
      allowed: isActive
        ? [
            { title: 'Buyer Marketplace Login', desc: 'Can authenticate to Buyer2 web platform via credentials or OTP.' },
            { title: 'Public Marketplace Browsing', desc: 'Can search products, explore seller shops, and compare service packages.' },
            { title: 'Shopping Cart & Order Placement', desc: 'Can add items to cart, select delivery address, and checkout orders.' },
            { title: 'Service Appointment Bookings', desc: 'Can book on-demand and scheduled home/professional services.' },
            { title: 'Reviews & Ratings', desc: 'Can submit verified buyer reviews and seller ratings on completed orders.' },
          ]
        : [
            { title: 'Public Guest Browsing', desc: 'Can view unauthenticated public landing pages only.' },
            { title: 'Order History Inquiries', desc: 'Support team can look up past completed orders on behalf of customer.' },
          ],
      restricted: isActive
        ? [
            { title: 'No Administrative Restrictions', desc: 'Operating with full standard buyer credentials.' },
          ]
        : [
            { title: 'Buyer Portal Login Blocked', desc: 'Sign-in attempts are rejected with HTTP 403 Forbidden (Account Inactive).' },
            { title: 'Cart Additions Blocked', desc: 'POST /api/buyer/cart is rejected with HTTP 403 (Account Inactive).' },
            { title: 'Order Checkout Blocked', desc: 'POST /api/buyer/orders is rejected with HTTP 403 (Cannot place order).' },
            { title: 'Service Bookings Blocked', desc: 'POST /api/buyer/bookings is rejected with HTTP 403 (Cannot book service).' },
          ],
    };
  }

  if (role === 'delivery') {
    return {
      summary: isActive
        ? 'Delivery agent is active. Can go online, receive parcel dispatch assignments, and deliver.'
        : 'Delivery agent is deactivated/suspended. Driver app login is blocked and dispatch assignments are prohibited.',
      allowed: isActive
        ? [
            { title: 'Driver App Login', desc: 'Can log in to Deliver3 mobile/driver app.' },
            { title: 'Online Availability Toggle', desc: 'Can mark status as Online to receive real-time delivery dispatches.' },
            { title: 'Order Pickup & Drop-off Assignments', desc: 'Admin and dispatch system can assign delivery orders to this driver.' },
            { title: 'COD Cash Collection & Settlement', desc: 'Authorized to collect Cash on Delivery and reconcile with dispatch.' },
          ]
        : [
            { title: 'Historical Delivery Logs', desc: 'Past trip logs and completed COD settlements preserved for audit.' },
          ],
      restricted: isActive
        ? [
            { title: 'No Administrative Restrictions', desc: 'Operating with full delivery courier credentials.' },
          ]
        : [
            { title: 'Driver App Sign-In Blocked', desc: 'App login is blocked with HTTP 403 Forbidden (Account Not Active).' },
            { title: 'Forced Offline Status', desc: 'Driver is automatically taken offline and hidden from dispatch board.' },
            { title: 'Dispatch Assignments Blocked', desc: 'Admin dispatch system strictly rejects assigning new orders to this worker.' },
            { title: 'Package Pickups Prohibited', desc: 'Cannot scan or accept custody of merchant packages.' },
          ],
    };
  }

  // Service Executer
  return {
    summary: isActive
      ? 'Service executor is active. Can go online, receive service job dispatches, and complete tasks.'
      : 'Service executor is deactivated/suspended. App login is blocked and job assignments are prohibited.',
    allowed: isActive
      ? [
          { title: 'Service Partner Portal Login', desc: 'Can log in to Deliver3 service executor app.' },
          { title: 'Online Availability Toggle', desc: 'Can go Online to indicate availability for customer service requests.' },
          { title: 'Job Dispatches & Appointments', desc: 'Can receive and accept scheduled customer service requests.' },
          { title: 'Job Completion & Fee Collection', desc: 'Can execute onsite service, update milestone status, and collect service fees.' },
        ]
      : [
          { title: 'Historical Service Logs', desc: 'Past service records and completion certifications preserved.' },
        ],
    restricted: isActive
      ? [
          { title: 'No Administrative Restrictions', desc: 'Operating with full service partner credentials.' },
        ]
      : [
          { title: 'Service Partner Sign-In Blocked', desc: 'App login is blocked with HTTP 403 Forbidden (Account Not Active).' },
          { title: 'Forced Offline Status', desc: 'Partner is automatically taken offline and hidden from dispatch board.' },
          { title: 'Service Dispatches Blocked', desc: 'Admin dispatch system strictly rejects assigning new service bookings to this worker.' },
          { title: 'Customer Contact Prohibited', desc: 'Cannot receive customer contact details or initiate onsite appointments.' },
        ],
  };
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

  // Active Tab
  const [activeTab, setActiveTab] = useState<'profile' | 'storefront' | 'orders' | 'workforce' | 'raw'>('profile');

  // Delete modal state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmationText, setDeleteConfirmationText] = useState('');

  // Status governance modal state
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [targetStatus, setTargetStatus] = useState<'active' | 'inactive' | 'suspended' | 'banned'>('inactive');
  const [statusReason, setStatusReason] = useState('');
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  // Editable Form Data
  const [userData, setUserData] = useState<any>(null);
  const [formData, setFormData] = useState({
    // Profile
    fullName: '',
    email: '',
    phone: '',
    emailVerified: false,
    phoneVerified: false,
    accountStatus: 'active',
    verificationStatus: 'verified',

    // Storefront (for sellers)
    shopName: '',
    shopType: 'goods',
    shopStatus: 'active',
    categories: [] as string[],
    subcategories: [] as string[],

    // Workforce (delivery & service)
    deliveryVehicleType: 'motorcycle',
    deliveryVehicleNumber: '',
    deliveryStatus: 'active',
    city: '',
    state: '',
    providerStatus: 'active',

    // New tag input states
    newCategoryInput: '',
    newSubcategoryInput: '',
  });

  const [isDirty, setIsDirty] = useState(false);

  // Load User Data
  const loadUser = async () => {
    setIsLoading(true);
    setError('');
    try {
      const typeQuery = initialTypeHint ? `?type=${encodeURIComponent(initialTypeHint)}` : '';
      const response = await fetch(`/api/admin/users/${encodeURIComponent(id)}${typeQuery}`, {
        cache: 'no-store',
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || 'Unable to retrieve user information.');
      }

      const user = payload.user || payload;
      setUserData(user);

      // Populate form fields
      const isSeller = user.record_type === 'seller' || Boolean(user.seller_id) || Boolean(user.shop_id);
      const isBuyer = user.record_type === 'buyer' || Boolean(user.buyer_id);

      const fullName = user.seller_full_name || user.buyer_full_name || user.fullName || user.delivery_full_name || user.provider_name || '';
      const email = user.seller_email || user.buyer_email || user.email || user.delivery_email || user.provider_email || '';
      const phone = user.seller_phone_number || user.buyer_phone_number || user.phone || user.delivery_phone_number || user.provider_phone_number || '';
      
      const emailVerified = Boolean(user.seller_email_verified ?? user.buyer_email_verified ?? user.email_verified ?? user.emailVerified);
      const phoneVerified = Boolean(user.seller_phone_verified ?? user.buyer_phone_verified ?? user.phone_verified ?? user.phoneVerified);
      const accountStatus = user.seller_account_status || user.buyer_account_status || user.account_status || user.delivery_status || user.provider_status || 'active';
      const verificationStatus = user.seller_verification_status || (emailVerified ? 'verified' : 'unverified');

      const shopName = user.shop_name || user.shopName || '';
      const shopType = user.shop_type || user.shopType || 'goods';
      const shopStatus = user.shop_status || 'active';
      const categories = user.shop_categories || user.categories || [];
      const subcategories = user.shop_subcategories || user.subcategories || [];

      const deliveryVehicleType = user.delivery_vehicle_type || user.vehicle_type || 'motorcycle';
      const deliveryVehicleNumber = user.delivery_vehicle_number || user.vehicle_number || '';
      const deliveryStatus = user.delivery_status || 'active';
      const city = user.city || '';
      const state = user.state || '';
      const providerStatus = user.provider_status || 'active';

      setFormData({
        fullName,
        email,
        phone,
        emailVerified,
        phoneVerified,
        accountStatus,
        verificationStatus,
        shopName,
        shopType,
        shopStatus,
        categories: Array.isArray(categories) ? categories : [],
        subcategories: Array.isArray(subcategories) ? subcategories : [],
        deliveryVehicleType,
        deliveryVehicleNumber,
        deliveryStatus,
        city,
        state,
        providerStatus,
        newCategoryInput: '',
        newSubcategoryInput: '',
      });

      setIsDirty(false);
    } catch (err: any) {
      setError(err?.message || 'Error loading user.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadUser();
  }, [id, initialTypeHint]);

  // Derived user roles
  const userRole = useMemo(() => {
    if (!userData) return 'user';
    if (userData.record_type === 'seller' || Boolean(userData.seller_id) || Boolean(userData.shop_id)) return 'seller';
    if (userData.record_type === 'buyer' || Boolean(userData.buyer_id)) return 'buyer';
    if (userData.record_type === 'delivery' || Boolean(userData.delivery_id)) return 'delivery';
    if (userData.record_type === 'service' || Boolean(userData.provider_id)) return 'service';
    return 'user';
  }, [userData]);

  const isSeller = userRole === 'seller';
  const isBuyer = userRole === 'buyer';
  const isDelivery = userRole === 'delivery';
  const isService = userRole === 'service';

  // Handle Form Change
  const updateField = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setIsDirty(true);
    setSuccessMessage('');
  };

  // Add Category Tag
  const handleAddCategory = () => {
    const trimmed = formData.newCategoryInput.trim().toLowerCase().replace(/\s+/g, '_');
    if (trimmed && !formData.categories.includes(trimmed)) {
      updateField('categories', [...formData.categories, trimmed]);
      updateField('newCategoryInput', '');
    }
  };

  // Remove Category Tag
  const handleRemoveCategory = (catToRemove: string) => {
    updateField('categories', formData.categories.filter((c) => c !== catToRemove));
  };

  // Add Subcategory Tag
  const handleAddSubcategory = () => {
    const trimmed = formData.newSubcategoryInput.trim().toLowerCase().replace(/\s+/g, '_');
    if (trimmed && !formData.subcategories.includes(trimmed)) {
      updateField('subcategories', [...formData.subcategories, trimmed]);
      updateField('newSubcategoryInput', '');
    }
  };

  // Remove Subcategory Tag
  const handleRemoveSubcategory = (subcatToRemove: string) => {
    updateField('subcategories', formData.subcategories.filter((s) => s !== subcatToRemove));
  };

  // Save Changes
  const handleSaveChanges = async () => {
    setIsSaving(true);
    setError('');
    setSuccessMessage('');

    try {
      const updatePayload: any = {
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
        updatePayload.categories = formData.categories;
        updatePayload.subcategories = formData.subcategories;
      }

      if (isDelivery) {
        updatePayload.delivery_vehicle_type = formData.deliveryVehicleType;
        updatePayload.delivery_vehicle_number = formData.deliveryVehicleNumber;
        updatePayload.delivery_status = formData.deliveryStatus;
        updatePayload.city = formData.city;
        updatePayload.state = formData.state;
      }

      if (isService) {
        updatePayload.provider_status = formData.providerStatus;
      }

      const response = await fetch(`/api/admin/users/${encodeURIComponent(id)}?type=${userRole}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatePayload),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || 'Failed to update user profile.');
      }

      setSuccessMessage('User profile and operational records successfully updated.');
      setIsDirty(false);
      void loadUser();
    } catch (err: any) {
      setError(err?.message || 'Error saving user.');
    } finally {
      setIsSaving(false);
    }
  };

  // Delete User
  const handleDeleteUser = async () => {
    if (deleteConfirmationText.trim().toUpperCase() !== 'DELETE') {
      setError('Please type DELETE in all capitals to confirm deletion.');
      return;
    }

    setIsDeleting(true);
    setError('');

    try {
      const response = await fetch(`/api/admin/users/${encodeURIComponent(id)}?type=${userRole}`, {
        method: 'DELETE',
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || 'Failed to delete user.');
      }

      // Successfully deleted, navigate back to directory
      router.push('/users?deleted=1');
    } catch (err: any) {
      setError(err?.message || 'Error deleting user.');
      setIsDeleting(false);
      setShowDeleteModal(false);
    }
  };

  // Status Change Handler
  const handleApplyStatusChange = async (newStatus: 'active' | 'inactive' | 'suspended' | 'banned', reason?: string) => {
    setIsUpdatingStatus(true);
    setError('');
    setSuccessMessage('');

    try {
      const response = await fetch(`/api/admin/users/${encodeURIComponent(id)}/status?type=${userRole}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: newStatus,
          reason: reason || `Admin updated status to ${newStatus}`,
          record_type: userRole,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || payload?.message || 'Failed to update account status.');
      }

      setFormData((prev) => ({
        ...prev,
        accountStatus: newStatus,
        shopStatus: newStatus === 'active' ? 'active' : 'inactive',
        deliveryStatus: newStatus,
        providerStatus: newStatus,
      }));

      setSuccessMessage(
        payload?.message || `User account status successfully set to ${newStatus.toUpperCase()}. Associated permissions and operational visibility synchronized.`
      );
      setShowStatusModal(false);
      setStatusReason('');
      void loadUser();
    } catch (err: any) {
      setError(err?.message || 'Error updating status.');
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleCopy = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const formattedJoinedDate = useMemo(() => {
    if (!userData) return { date: '—', time: '' };
    const raw = userData.buyer_created_at || userData.seller_created_at || userData.delivery_created_at || userData.provider_created_at || userData.created_at || userData.createdAt;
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
      <div className="flex h-96 flex-col items-center justify-center gap-3">
        <RefreshCw className="h-6 w-6 animate-spin text-zinc-900" />
        <p className="text-sm font-medium text-zinc-600">Retrieving complete user profile records...</p>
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
              onClick={() => void loadUser()}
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
        <div className="flex items-center gap-2 text-xs sm:text-sm text-zinc-500">
          <Link href="/users" className="hover:text-zinc-900 flex items-center gap-1 font-medium transition-colors">
            <ArrowLeft className="h-3.5 w-3.5" />
            Users
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-zinc-300" />
          <span className="capitalize text-zinc-700 font-medium">
            {isSeller ? 'Seller Account' : isBuyer ? 'Buyer Account' : isDelivery ? 'Delivery Agent' : isService ? 'Service Partner' : 'Account'}
          </span>
          <ChevronRight className="h-3.5 w-3.5 text-zinc-300" />
          <span className="font-mono text-zinc-900 font-semibold truncate max-w-[180px] sm:max-w-[260px]">
            {id}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Quick Activate / Deactivate Toggle Button */}
          {formData.accountStatus === 'active' ? (
            <button
              type="button"
              onClick={() => {
                setTargetStatus('inactive');
                setShowStatusModal(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 transition-all cursor-pointer shadow-xs"
              title="Deactivate this user account and freeze operational permissions"
            >
              <Ban className="h-3.5 w-3.5 text-amber-700" />
              <span>Deactivate User</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setTargetStatus('active');
                setShowStatusModal(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition-all cursor-pointer shadow-xs"
              title="Activate this user account and restore platform permissions"
            >
              <CheckCircle className="h-3.5 w-3.5 text-emerald-700" />
              <span>Activate User</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setTargetStatus(formData.accountStatus as any || 'active');
              setShowStatusModal(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 shadow-xs cursor-pointer"
            title="Open comprehensive status governance and operational permissions manager"
          >
            <ShieldAlert className="h-3.5 w-3.5 text-zinc-600" />
            <span>Manage Status</span>
          </button>

          <button
            type="button"
            onClick={() => void loadUser()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 shadow-xs cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>

          <button
            type="button"
            onClick={() => setShowDeleteModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50/50 px-3.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-100/80 transition-all cursor-pointer shadow-xs"
          >
            <Trash2 className="h-3.5 w-3.5 text-red-600" />
            Delete User
          </button>

          <button
            type="button"
            onClick={handleSaveChanges}
            disabled={isSaving || !isDirty}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white transition-all shadow-xs cursor-pointer ${
              isDirty
                ? 'bg-zinc-900 hover:bg-zinc-800'
                : 'bg-zinc-400 opacity-60 cursor-not-allowed'
            }`}
          >
            {isSaving ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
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
                isSeller ? 'bg-zinc-900' : isBuyer ? 'bg-blue-600' : 'bg-emerald-600'
              }`}
            >
              {isSeller ? (
                <Store className="h-7 w-7 text-white" />
              ) : isBuyer ? (
                <ShoppingBag className="h-7 w-7 text-white" />
              ) : (
                <UserCheck className="h-7 w-7 text-white" />
              )}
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
                      : isBuyer
                      ? 'border border-blue-200 bg-blue-50 text-blue-800'
                      : 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                  }`}
                >
                  {isSeller
                    ? formData.shopType === 'services'
                      ? 'Services Seller'
                      : formData.shopType === 'hybrid_seller'
                      ? 'Hybrid Seller'
                      : 'Goods Seller'
                    : isBuyer
                    ? 'Buyer Account'
                    : isDelivery
                    ? 'Delivery Agent'
                    : 'Service Partner'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setTargetStatus(formData.accountStatus === 'active' ? 'inactive' : 'active');
                    setShowStatusModal(true);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize cursor-pointer transition-all hover:ring-2 hover:ring-offset-1 ${
                    formData.accountStatus === 'active'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:ring-emerald-400'
                      : formData.accountStatus === 'suspended'
                      ? 'border-amber-200 bg-amber-50 text-amber-700 hover:ring-amber-400'
                      : 'border-zinc-200 bg-zinc-100 text-zinc-600 hover:ring-zinc-400'
                  }`}
                  title="Click to change account status"
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${formData.accountStatus === 'active' ? 'bg-emerald-500' : formData.accountStatus === 'suspended' ? 'bg-amber-500' : 'bg-zinc-400'}`} />
                  <span>{formData.accountStatus}</span>
                  <span className="text-[10px] text-zinc-400 underline ml-0.5 font-normal">Change</span>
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

          {/* Quick Stats / Meta */}
          <div className="flex flex-wrap sm:flex-col sm:items-end gap-3 text-xs border-t sm:border-t-0 pt-3 sm:pt-0 border-zinc-100 text-zinc-500">
            <div className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-zinc-400" />
              <span>Registered:</span>
              <span className="font-semibold text-zinc-800">{formattedJoinedDate.date}</span>
              {formattedJoinedDate.time && <span className="text-zinc-400 text-[11px]">({formattedJoinedDate.time})</span>}
            </div>

            {/* Quick Identifier Copy */}
            <div className="flex items-center gap-1.5 font-mono text-xs">
              <span className="text-zinc-400 font-sans">Identifier:</span>
              <span className="bg-zinc-100 px-2 py-0.5 rounded-md font-semibold text-zinc-800">{id}</span>
              <button
                type="button"
                onClick={() => handleCopy(id, 'hero_id')}
                className="text-zinc-400 hover:text-zinc-800 transition-colors cursor-pointer"
                title="Copy Identifier"
              >
                {copiedField === 'hero_id' ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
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
              activeTab === 'profile'
                ? 'border-zinc-900 text-zinc-900 font-semibold'
                : 'border-transparent text-zinc-500 hover:text-zinc-800'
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
                activeTab === 'storefront'
                  ? 'border-zinc-900 text-zinc-900 font-semibold'
                  : 'border-transparent text-zinc-500 hover:text-zinc-800'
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
                activeTab === 'orders'
                  ? 'border-zinc-900 text-zinc-900 font-semibold'
                  : 'border-transparent text-zinc-500 hover:text-zinc-800'
              }`}
            >
              <Package className="h-4 w-4" />
              {isBuyer ? 'Addresses & Orders' : 'Store Catalog & Volume'}
            </button>
          )}

          {(isDelivery || isService) && (
            <button
              type="button"
              onClick={() => setActiveTab('workforce')}
              className={`flex items-center gap-2 pb-3.5 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'workforce'
                  ? 'border-zinc-900 text-zinc-900 font-semibold'
                  : 'border-transparent text-zinc-500 hover:text-zinc-800'
              }`}
            >
              <Truck className="h-4 w-4" />
              Workforce Operations
            </button>
          )}

          <button
            type="button"
            onClick={() => setActiveTab('raw')}
            className={`flex items-center gap-2 pb-3.5 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'raw'
                ? 'border-zinc-900 text-zinc-900 font-semibold'
                : 'border-transparent text-zinc-500 hover:text-zinc-800'
            }`}
          >
            <FileText className="h-4 w-4" />
            Raw System Metadata
          </button>
        </nav>
      </div>

      {/* Tab 1: Profile & Security */}
      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Platform Governance & Operational Permissions Policy Card */}
            {(() => {
              const matrix = getUserPermissionMatrix(userRole, formData.accountStatus);
              const isActive = formData.accountStatus === 'active';
              return (
                <div className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-zinc-100 pb-4">
                    <div className="flex items-center gap-2.5">
                      <div className={`flex h-9 w-9 items-center justify-center rounded-xl font-bold text-white shadow-xs ${isActive ? 'bg-emerald-600' : 'bg-amber-600'}`}>
                        {isActive ? <ShieldCheck className="h-5 w-5" /> : <ShieldAlert className="h-5 w-5" />}
                      </div>
                      <div>
                        <h3 className="text-sm sm:text-base font-bold text-zinc-900">
                          Platform Governance & Operational Permissions Policy
                        </h3>
                        <p className="text-xs text-zinc-500">
                          Enforced capabilities for <span className="font-semibold text-zinc-700 capitalize">{userRole === 'seller' ? 'Seller (seller1)' : userRole === 'buyer' ? 'Buyer (buyer2)' : userRole === 'delivery' ? 'Delivery Agent (deliver3)' : 'Service Executer (deliver3)'}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide ${isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                        <span className={`h-2 w-2 rounded-full ${isActive ? 'bg-emerald-600 animate-pulse' : 'bg-amber-600'}`} />
                        {formData.accountStatus}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setTargetStatus(isActive ? 'inactive' : 'active');
                          setShowStatusModal(true);
                        }}
                        className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 transition-all cursor-pointer shadow-2xs"
                      >
                        Change Status
                      </button>
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm font-medium text-zinc-600 bg-zinc-50 p-3 rounded-xl border border-zinc-100">
                    <Info className="inline h-4 w-4 text-zinc-500 mr-1.5 -mt-0.5" />
                    {matrix.summary}
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                    {/* What this user CAN do */}
                    <div className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-4 space-y-3">
                      <div className="flex items-center gap-2 text-emerald-900 font-bold text-xs uppercase tracking-wider border-b border-emerald-200/60 pb-2">
                        <CheckCircle className="h-4 w-4 text-emerald-600" />
                        <span>Authorized Operations ({matrix.allowed.length})</span>
                      </div>
                      <div className="space-y-2.5">
                        {matrix.allowed.map((rule, idx) => (
                          <div key={idx} className="space-y-0.5">
                            <p className="text-xs font-semibold text-zinc-900 flex items-center gap-1.5">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 shrink-0" />
                              {rule.title}
                            </p>
                            <p className="text-[11px] text-zinc-600 pl-3 leading-relaxed">{rule.desc}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* What this user CANNOT do */}
                    <div className="rounded-xl border border-red-100 bg-red-50/40 p-4 space-y-3">
                      <div className="flex items-center gap-2 text-red-900 font-bold text-xs uppercase tracking-wider border-b border-red-200/60 pb-2">
                        <Ban className="h-4 w-4 text-red-600" />
                        <span>Restricted / Blocked Operations ({matrix.restricted.length})</span>
                      </div>
                      <div className="space-y-2.5">
                        {matrix.restricted.map((rule, idx) => (
                          <div key={idx} className="space-y-0.5">
                            <p className="text-xs font-semibold text-zinc-900 flex items-center gap-1.5">
                              <span className="h-1.5 w-1.5 rounded-full bg-red-600 shrink-0" />
                              {rule.title}
                            </p>
                            <p className="text-[11px] text-zinc-600 pl-3 leading-relaxed">{rule.desc}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Identity & Personal Info */}
            <div className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
              <h3 className="text-sm sm:text-base font-bold text-zinc-900 border-b border-zinc-100 pb-3 flex items-center gap-2">
                <User className="h-4 w-4 text-zinc-600" />
                Personal & Contact Information
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Full Legal / Registered Name
                  </label>
                  <input
                    type="text"
                    value={formData.fullName}
                    onChange={(e) => updateField('fullName', e.target.value)}
                    className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
                    placeholder="Enter full name"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Registered Email Address
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => updateField('email', e.target.value)}
                    className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
                    placeholder="name@domain.com"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Primary Phone Number
                  </label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => updateField('phone', e.target.value)}
                    className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
                    placeholder="+91..."
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Account Status
                  </label>
                  <select
                    value={formData.accountStatus}
                    onChange={(e) => updateField('accountStatus', e.target.value)}
                    className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 cursor-pointer"
                  >
                    <option value="active">Active (Full Access)</option>
                    <option value="suspended">Suspended (Restricted)</option>
                    <option value="inactive">Inactive / Draft</option>
                    <option value="banned">Banned (Blocked)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Verification & Security Credentials */}
            <div className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
              <h3 className="text-sm sm:text-base font-bold text-zinc-900 border-b border-zinc-100 pb-3 flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Security & Verification Overrides
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex items-center justify-between p-3.5 rounded-xl border border-zinc-100 bg-zinc-50/60">
                  <div>
                    <p className="text-xs font-semibold text-zinc-800">Email Verification</p>
                    <p className="text-[11px] text-zinc-500">Status of OTP email challenge</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateField('emailVerified', !formData.emailVerified)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      formData.emailVerified ? 'bg-zinc-900' : 'bg-zinc-200'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition duration-200 ease-in-out ${
                        formData.emailVerified ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between p-3.5 rounded-xl border border-zinc-100 bg-zinc-50/60">
                  <div>
                    <p className="text-xs font-semibold text-zinc-800">Phone Verification</p>
                    <p className="text-[11px] text-zinc-500">Status of SMS OTP confirmation</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateField('phoneVerified', !formData.phoneVerified)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      formData.phoneVerified ? 'bg-zinc-900' : 'bg-zinc-200'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition duration-200 ease-in-out ${
                        formData.phoneVerified ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: System Metadata Cards */}
          <div className="space-y-6">
            <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                Database Identifiers
              </h3>

              <div className="space-y-3 text-xs">
                {userData?.seller_id && (
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-zinc-50 border border-zinc-100">
                    <span className="text-zinc-500">Seller ID:</span>
                    <div className="flex items-center gap-1.5 font-mono font-semibold text-zinc-800">
                      <span>{userData.seller_id}</span>
                      <button
                        type="button"
                        onClick={() => handleCopy(userData.seller_id, 'sid')}
                        className="text-zinc-400 hover:text-zinc-700 cursor-pointer"
                      >
                        {copiedField === 'sid' ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </div>
                )}

                {userData?.buyer_id && (
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-zinc-50 border border-zinc-100">
                    <span className="text-zinc-500">Buyer ID:</span>
                    <div className="flex items-center gap-1.5 font-mono font-semibold text-zinc-800">
                      <span>{userData.buyer_id}</span>
                      <button
                        type="button"
                        onClick={() => handleCopy(userData.buyer_id, 'bid')}
                        className="text-zinc-400 hover:text-zinc-700 cursor-pointer"
                      >
                        {copiedField === 'bid' ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </div>
                )}

                {userData?.user_id && (
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-zinc-50 border border-zinc-100">
                    <span className="text-zinc-500">User ID:</span>
                    <div className="flex items-center gap-1.5 font-mono text-zinc-700">
                      <span>{userData.user_id}</span>
                      <button
                        type="button"
                        onClick={() => handleCopy(userData.user_id, 'uid')}
                        className="text-zinc-400 hover:text-zinc-700 cursor-pointer"
                      >
                        {copiedField === 'uid' ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </div>
                )}

                {userData?.shop_id && (
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-zinc-50 border border-zinc-100">
                    <span className="text-zinc-500">Shop ID:</span>
                    <div className="flex items-center gap-1.5 font-mono text-zinc-700">
                      <span>{userData.shop_id}</span>
                      <button
                        type="button"
                        onClick={() => handleCopy(userData.shop_id, 'shid')}
                        className="text-zinc-400 hover:text-zinc-700 cursor-pointer"
                      >
                        {copiedField === 'shid' ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Quick Danger Zone */}
            <div className="rounded-2xl border border-red-200 bg-red-50/40 p-5 space-y-3">
              <h4 className="text-xs font-bold text-red-900 flex items-center gap-1.5 uppercase tracking-wider">
                <AlertTriangle className="h-4 w-4 text-red-600" />
                Account Deletion
              </h4>
              <p className="text-xs text-red-700">
                Permanently purge this account from PostgreSQL authentication records and MongoDB documents.
              </p>
              <button
                type="button"
                onClick={() => setShowDeleteModal(true)}
                className="w-full rounded-xl bg-red-600 py-2 text-xs font-semibold text-white hover:bg-red-700 transition-colors shadow-xs cursor-pointer"
              >
                Delete Account
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Storefront & Taxonomy (Sellers) */}
      {activeTab === 'storefront' && isSeller && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 shadow-xs space-y-5">
            <h3 className="text-sm sm:text-base font-bold text-zinc-900 border-b border-zinc-100 pb-3 flex items-center gap-2">
              <Store className="h-4 w-4 text-zinc-700" />
              Storefront Profile & Configuration
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Public Store Name
                </label>
                <input
                  type="text"
                  value={formData.shopName}
                  onChange={(e) => updateField('shopName', e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
                  placeholder="Store / Brand name"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Storefront Model (Shop Type)
                </label>
                <select
                  value={formData.shopType}
                  onChange={(e) => updateField('shopType', e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 cursor-pointer"
                >
                  <option value="goods">Goods Seller (Physical Products)</option>
                  <option value="services">Services Seller (Bookings & Consultations)</option>
                  <option value="hybrid_seller">Hybrid Seller (Goods & Services)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Store Operating Status
                </label>
                <select
                  value={formData.shopStatus}
                  onChange={(e) => updateField('shopStatus', e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 cursor-pointer"
                >
                  <option value="active">Active (Visible in Marketplace)</option>
                  <option value="inactive">Inactive (Hidden)</option>
                  <option value="draft">Draft (Onboarding)</option>
                  <option value="suspended">Suspended</option>
                </select>
              </div>
            </div>

            {/* Categories Tag Manager */}
            <div className="border-t border-zinc-100 pt-4 space-y-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-600 mb-1">
                  Registered Categories
                </label>
                <p className="text-xs text-zinc-400 mb-2">Categories this seller is approved to list products/services in.</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {formData.categories.map((cat) => (
                  <span
                    key={cat}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 text-white px-2.5 py-1 text-xs font-medium"
                  >
                    <span>{cat}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveCategory(cat)}
                      className="text-zinc-400 hover:text-white cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ))}

                {formData.categories.length === 0 && (
                  <span className="text-xs text-zinc-400 italic">No categories assigned.</span>
                )}
              </div>

              <div className="flex items-center gap-2 pt-2 max-w-sm">
                <input
                  type="text"
                  value={formData.newCategoryInput}
                  onChange={(e) => updateField('newCategoryInput', e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCategory();
                    }
                  }}
                  placeholder="Add category (e.g. electronics)"
                  className="flex-1 rounded-xl border border-zinc-200 px-3 py-1.5 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddCategory}
                  className="rounded-xl bg-zinc-100 border border-zinc-200 px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-200 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Subcategories Tag Manager */}
            <div className="border-t border-zinc-100 pt-4 space-y-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-600 mb-1">
                  Specialized Subcategories
                </label>
                <p className="text-xs text-zinc-400 mb-2">Specializations and product classification tags.</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {formData.subcategories.map((subcat) => (
                  <span
                    key={subcat}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-100 border border-zinc-200 text-zinc-800 px-2.5 py-1 text-xs font-medium"
                  >
                    <span>{subcat}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSubcategory(subcat)}
                      className="text-zinc-400 hover:text-zinc-800 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ))}

                {formData.subcategories.length === 0 && (
                  <span className="text-xs text-zinc-400 italic">No subcategories assigned.</span>
                )}
              </div>

              <div className="flex items-center gap-2 pt-2 max-w-sm">
                <input
                  type="text"
                  value={formData.newSubcategoryInput}
                  onChange={(e) => updateField('newSubcategoryInput', e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddSubcategory();
                    }
                  }}
                  placeholder="Add specialty (e.g. handmade)"
                  className="flex-1 rounded-xl border border-zinc-200 px-3 py-1.5 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddSubcategory}
                  className="rounded-xl bg-zinc-100 border border-zinc-200 px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-200 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Orders, Addresses & Activity */}
      {activeTab === 'orders' && (
        <div className="space-y-6">
          {/* Buyer Addresses */}
          {isBuyer && Array.isArray(userData?.addresses) && userData.addresses.length > 0 && (
            <div className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
              <h3 className="text-sm sm:text-base font-bold text-zinc-900 border-b border-zinc-100 pb-3 flex items-center gap-2">
                <MapPin className="h-4 w-4 text-zinc-600" />
                Saved Delivery Addresses ({userData.addresses.length})
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {userData.addresses.map((addr: any, idx: number) => (
                  <div key={idx} className="rounded-xl border border-zinc-200 bg-zinc-50/60 p-4 space-y-1 text-xs sm:text-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-zinc-900">{addr.address_recipient_name || 'Recipient'}</span>
                      {addr.address_is_default && (
                        <span className="rounded-md bg-zinc-900 text-white text-[10px] font-bold px-2 py-0.5">
                          Default
                        </span>
                      )}
                    </div>
                    <p className="text-zinc-600">{addr.address_line_1} {addr.address_line_2}</p>
                    <p className="text-zinc-600">{addr.address_city}, {addr.address_state} - {addr.address_pin_code}</p>
                    <p className="text-zinc-500 font-mono text-xs">{addr.address_phone_number}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recent Orders */}
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
            <h3 className="text-sm sm:text-base font-bold text-zinc-900 border-b border-zinc-100 pb-3 flex items-center gap-2">
              <Package className="h-4 w-4 text-zinc-600" />
              Recent Orders / Transactions
            </h3>

            {Array.isArray(userData?.orders) && userData.orders.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm whitespace-nowrap">
                  <thead>
                    <tr className="border-b border-zinc-200 text-zinc-500">
                      <th className="py-2 px-3 font-semibold">Order ID</th>
                      <th className="py-2 px-3 font-semibold">Total Amount</th>
                      <th className="py-2 px-3 font-semibold">Status</th>
                      <th className="py-2 px-3 font-semibold">Payment</th>
                      <th className="py-2 px-3 font-semibold">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {userData.orders.map((ord: any) => (
                      <tr key={ord.order_id} className="hover:bg-zinc-50">
                        <td className="py-2.5 px-3 font-mono font-medium text-zinc-800">{ord.order_id}</td>
                        <td className="py-2.5 px-3 font-bold text-zinc-900">₹{Number(ord.order_total_amount || 0).toLocaleString()}</td>
                        <td className="py-2.5 px-3">
                          <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs capitalize text-zinc-700">
                            {ord.order_status}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 capitalize text-zinc-600">{ord.order_payment_status || 'pending'}</td>
                        <td className="py-2.5 px-3 text-zinc-500">
                          {new Date(ord.order_created_at).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs text-zinc-400 italic">No recent transactions recorded for this account.</p>
            )}
          </div>
        </div>
      )}

      {/* Tab 4: Workforce Operations (Delivery & Service Agents) */}
      {activeTab === 'workforce' && (isDelivery || isService) && (
        <div className="space-y-6">
          {/* Delivery Agent Management */}
          {isDelivery && (
            <div className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 shadow-xs space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-zinc-100 pb-3 gap-2">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-zinc-900 flex items-center gap-2">
                    <Truck className="h-4 w-4 text-zinc-700" />
                    Delivery Fleet & Vehicle Configuration
                  </h3>
                  <p className="text-xs text-zinc-500">Fleet telemetry, vehicle type, and field assignment settings.</p>
                </div>
                {userData?.delivery_id && (
                  <Link
                    href={`/delivery/approved-agents/${encodeURIComponent(userData.delivery_id)}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-900 hover:text-black underline underline-offset-4"
                  >
                    <span>Open Live Telemetry Console</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Vehicle Type
                  </label>
                  <select
                    value={formData.deliveryVehicleType}
                    onChange={(e) => updateField('deliveryVehicleType', e.target.value)}
                    className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 cursor-pointer"
                  >
                    <option value="motorcycle">Motorcycle / Bike</option>
                    <option value="scooter">Scooter / Moped</option>
                    <option value="electric_bike">Electric Bike / EV</option>
                    <option value="car">Car / Sedan</option>
                    <option value="van">Delivery Van</option>
                    <option value="truck">Cargo Truck</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Vehicle Registration Number
                  </label>
                  <input
                    type="text"
                    value={formData.deliveryVehicleNumber}
                    onChange={(e) => updateField('deliveryVehicleNumber', e.target.value)}
                    className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm font-mono text-zinc-900 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
                    placeholder="e.g. DL-01-AB-1234"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Operational Status
                  </label>
                  <select
                    value={formData.deliveryStatus}
                    onChange={(e) => updateField('deliveryStatus', e.target.value)}
                    className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 cursor-pointer"
                  >
                    <option value="active">Active (Available for Orders)</option>
                    <option value="on_delivery">On Delivery (En Route)</option>
                    <option value="offline">Offline (Off-Duty)</option>
                    <option value="suspended">Suspended (Restricted)</option>
                    <option value="blocked">Blocked</option>
                  </select>
                </div>
              </div>

              {/* Geographic Territory */}
              <div className="border-t border-zinc-100 pt-4 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-600">
                  Operating Territory & City Base
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 mb-1">Operating City</label>
                    <input
                      type="text"
                      value={formData.city}
                      onChange={(e) => updateField('city', e.target.value)}
                      className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
                      placeholder="e.g. Mumbai, New Delhi"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 mb-1">State / Province</label>
                    <input
                      type="text"
                      value={formData.state}
                      onChange={(e) => updateField('state', e.target.value)}
                      className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
                      placeholder="e.g. Maharashtra, Delhi"
                    />
                  </div>
                </div>
              </div>

              {/* Operational Metrics Cards */}
              <div className="border-t border-zinc-100 pt-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-600 mb-3">
                  Historical Performance Snapshot
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                  <div className="rounded-xl border border-zinc-200 bg-zinc-50/60 p-3">
                    <p className="text-[11px] text-zinc-500 font-medium">Deliveries Completed</p>
                    <p className="text-lg font-bold text-zinc-900 mt-0.5">{userData?.completedDeliveries ?? '0'}</p>
                  </div>
                  <div className="rounded-xl border border-zinc-200 bg-zinc-50/60 p-3">
                    <p className="text-[11px] text-zinc-500 font-medium">Customer Rating</p>
                    <p className="text-lg font-bold text-zinc-900 mt-0.5">★ {Number(userData?.delivery_rating || 5.0).toFixed(1)}</p>
                  </div>
                  <div className="rounded-xl border border-zinc-200 bg-zinc-50/60 p-3">
                    <p className="text-[11px] text-zinc-500 font-medium">COD In-Hand</p>
                    <p className="text-lg font-bold text-zinc-900 mt-0.5">₹{Number(userData?.totalCODCollected || 0).toLocaleString()}</p>
                  </div>
                  <div className="rounded-xl border border-zinc-200 bg-zinc-50/60 p-3">
                    <p className="text-[11px] text-zinc-500 font-medium">Fulfillment Rate</p>
                    <p className="text-lg font-bold text-emerald-600 mt-0.5">{userData?.deliveryCompletionRate ?? 100}%</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Service Partner Management */}
          {isService && (
            <div className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 shadow-xs space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-zinc-100 pb-3 gap-2">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-zinc-900 flex items-center gap-2">
                    <UserCog className="h-4 w-4 text-zinc-700" />
                    Service Partner Operational Console
                  </h3>
                  <p className="text-xs text-zinc-500">Service execution availability, booking quotas, and ratings.</p>
                </div>
                {userData?.provider_id && (
                  <Link
                    href={`/service/approved-executors/${encodeURIComponent(userData.provider_id)}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-900 hover:text-black underline underline-offset-4"
                  >
                    <span>Open Service Dispatch Console</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Operating Status
                  </label>
                  <select
                    value={formData.providerStatus}
                    onChange={(e) => updateField('providerStatus', e.target.value)}
                    className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 cursor-pointer"
                  >
                    <option value="active">Active (Accepting Bookings)</option>
                    <option value="on_job">On Job (In Session)</option>
                    <option value="offline">Offline</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Provider Identifier
                  </label>
                  <div className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm font-mono text-zinc-800">
                    {userData?.provider_id || id}
                  </div>
                </div>
              </div>

              {/* Service Metrics */}
              <div className="border-t border-zinc-100 pt-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-600 mb-3">
                  Service Performance
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-center">
                  <div className="rounded-xl border border-zinc-200 bg-zinc-50/60 p-3">
                    <p className="text-[11px] text-zinc-500 font-medium">Completed Bookings</p>
                    <p className="text-lg font-bold text-zinc-900 mt-0.5">{userData?.completedBookings ?? '0'}</p>
                  </div>
                  <div className="rounded-xl border border-zinc-200 bg-zinc-50/60 p-3">
                    <p className="text-[11px] text-zinc-500 font-medium">Client Rating</p>
                    <p className="text-lg font-bold text-zinc-900 mt-0.5">★ {Number(userData?.provider_rating || 5.0).toFixed(1)}</p>
                  </div>
                  <div className="rounded-xl border border-zinc-200 bg-zinc-50/60 p-3">
                    <p className="text-[11px] text-zinc-500 font-medium">Active Bookings</p>
                    <p className="text-lg font-bold text-blue-600 mt-0.5">{userData?.activeBookings ?? '0'}</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 5: Raw System JSON Inspector */}
      {activeTab === 'raw' && (
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 shadow-xs space-y-3">
          <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-zinc-900 flex items-center gap-2">
                <FileText className="h-4 w-4 text-zinc-600" />
                Raw Document Inspector
              </h3>
              <p className="text-xs text-zinc-400">Complete synchronized record from PostgreSQL and MongoDB clusters.</p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(JSON.stringify(userData, null, 2), 'raw_json')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 cursor-pointer"
            >
              {copiedField === 'raw_json' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy JSON
                </>
              )}
            </button>
          </div>

          <pre className="overflow-x-auto rounded-xl bg-zinc-950 p-4 font-mono text-xs text-zinc-200 max-h-[500px]">
            {JSON.stringify(userData, null, 2)}
          </pre>
        </div>
      )}

      {/* Delete User Double-Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-fade-in">
          <div className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-red-600">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-100 text-red-700">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-zinc-900">Delete User Account?</h3>
                <p className="text-xs text-zinc-500">This action is permanent and irreversible.</p>
              </div>
            </div>

            <div className="rounded-xl border border-red-100 bg-red-50/60 p-3.5 text-xs text-red-800 space-y-2">
              <p className="font-semibold">You are about to permanently delete:</p>
              <p className="font-medium text-zinc-900">
                {formData.fullName} ({id})
              </p>
              <p className="text-[11px] text-red-700">
                All PostgreSQL identity records, authentication credentials, and MongoDB storefront documents will be permanently removed.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1.5 uppercase tracking-wider">
                Type DELETE to confirm:
              </label>
              <input
                type="text"
                value={deleteConfirmationText}
                onChange={(e) => setDeleteConfirmationText(e.target.value)}
                placeholder="DELETE"
                className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm font-mono text-zinc-900 focus:border-red-600 focus:outline-none focus:ring-2 focus:ring-red-600/20"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowDeleteModal(false);
                  setDeleteConfirmationText('');
                }}
                className="rounded-xl border border-zinc-200 px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteUser}
                disabled={isDeleting || deleteConfirmationText.trim().toUpperCase() !== 'DELETE'}
                className={`rounded-xl px-4 py-2 text-xs font-semibold text-white transition-all cursor-pointer ${
                  deleteConfirmationText.trim().toUpperCase() === 'DELETE'
                    ? 'bg-red-600 hover:bg-red-700 shadow-xs'
                    : 'bg-zinc-300 cursor-not-allowed'
                }`}
              >
                {isDeleting ? 'Deleting...' : 'Permanently Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Account Status Governance Modal */}
      {showStatusModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-fade-in">
          <div className="w-full max-w-lg rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-900 text-white">
                  <Shield className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-zinc-900">Manage Account Status</h3>
                  <p className="text-xs text-zinc-500">
                    Governance for {formData.fullName || id} ({userRole})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowStatusModal(false)}
                className="rounded-lg p-1 text-zinc-400 hover:text-zinc-700 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Status Option Radios */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-zinc-700 uppercase tracking-wider">
                Select Account Status
              </label>

              <div className="grid grid-cols-2 gap-2.5">
                {[
                  {
                    value: 'active',
                    label: 'Active (Unlocked)',
                    desc: 'Full access to portal, operations & transactions',
                    color: 'border-emerald-300 bg-emerald-50 text-emerald-900',
                    dot: 'bg-emerald-600',
                  },
                  {
                    value: 'inactive',
                    label: 'Inactive (Deactivated)',
                    desc: 'Login blocked & catalog/orders frozen',
                    color: 'border-zinc-300 bg-zinc-50 text-zinc-900',
                    dot: 'bg-zinc-500',
                  },
                  {
                    value: 'suspended',
                    label: 'Suspended (Policy Hold)',
                    desc: 'Temporary administrative hold on operations',
                    color: 'border-amber-300 bg-amber-50 text-amber-900',
                    dot: 'bg-amber-600',
                  },
                  {
                    value: 'banned',
                    label: 'Banned (Blocked)',
                    desc: 'Permanent restriction from all platforms',
                    color: 'border-red-300 bg-red-50 text-red-900',
                    dot: 'bg-red-600',
                  },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setTargetStatus(opt.value as any)}
                    className={`flex flex-col text-left p-3 rounded-xl border transition-all cursor-pointer ${
                      targetStatus === opt.value
                        ? `${opt.color} ring-2 ring-zinc-900 shadow-xs font-semibold`
                        : 'border-zinc-200 hover:border-zinc-300 bg-white text-zinc-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold flex items-center gap-1.5">
                        <span className={`h-2 w-2 rounded-full ${opt.dot}`} />
                        {opt.label}
                      </span>
                      {targetStatus === opt.value && <CheckCircle className="h-3.5 w-3.5 text-zinc-900 shrink-0" />}
                    </div>
                    <span className="text-[10px] text-zinc-500 line-clamp-2 leading-tight">
                      {opt.desc}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Dynamic Operational Impact Summary */}
            <div className="rounded-xl border border-zinc-200 bg-zinc-50/80 p-3.5 space-y-1.5">
              <p className="text-xs font-bold text-zinc-800 flex items-center gap-1.5">
                <AlertCircle className="h-3.5 w-3.5 text-zinc-600" />
                Operational Enforcement Impact:
              </p>
              <div className="text-[11px] text-zinc-600 space-y-1">
                {userRole === 'seller' && (
                  targetStatus === 'active' ? (
                    <p>• Storefront will be published (`shop_status: active`). Products and services will appear in Buyer2 search feeds. Seller will be allowed to log in and fulfill orders.</p>
                  ) : (
                    <p>• Storefront will be marked inactive. Products and services will be automatically hidden from buyer marketplace search. Seller portal login will be blocked (403).</p>
                  )
                )}
                {userRole === 'buyer' && (
                  targetStatus === 'active' ? (
                    <p>• Buyer will be permitted to log in, add products/services to cart, checkout orders, and submit service booking requests.</p>
                  ) : (
                    <p>• Buyer login will be blocked (403). Cart additions, order checkouts, and service bookings will be rejected with HTTP 403 Forbidden.</p>
                  )
                )}
                {userRole === 'delivery' && (
                  targetStatus === 'active' ? (
                    <p>• Delivery driver will be permitted to log in to driver app, go online, and accept parcel delivery assignments.</p>
                  ) : (
                    <p>• Driver app login will be blocked (403). Availability will be set to Offline. Dispatch system will block assigning new deliveries to this agent.</p>
                  )
                )}
                {userRole === 'service' && (
                  targetStatus === 'active' ? (
                    <p>• Service executor will be permitted to log in to partner portal, go online, and accept service booking appointments.</p>
                  ) : (
                    <p>• Service partner login will be blocked (403). Availability will be set to Offline. Dispatch system will block assigning new service requests to this worker.</p>
                  )
                )}
              </div>
            </div>

            {/* Reason */}
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">
                Administrative Reason / Audit Note (Optional)
              </label>
              <textarea
                rows={2}
                value={statusReason}
                onChange={(e) => setStatusReason(e.target.value)}
                placeholder="e.g. Account suspended due to policy investigation, or reactivated after verification..."
                className="w-full rounded-xl border border-zinc-200 p-2.5 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
              />
            </div>

            {/* Modal Buttons */}
            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-zinc-100">
              <button
                type="button"
                onClick={() => setShowStatusModal(false)}
                className="rounded-xl border border-zinc-200 px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleApplyStatusChange(targetStatus, statusReason)}
                disabled={isUpdatingStatus}
                className="rounded-xl bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 transition-all cursor-pointer shadow-xs"
              >
                {isUpdatingStatus ? 'Applying Change...' : `Confirm & Apply ${targetStatus.toUpperCase()}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
