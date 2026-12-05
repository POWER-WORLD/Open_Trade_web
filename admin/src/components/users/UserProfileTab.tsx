"use client";

import {
  AlertTriangle,
  Ban,
  Check,
  CheckCircle,
  Copy,
  Info,
  ShieldAlert,
  ShieldCheck,
  User,
} from 'lucide-react';
import type { UpdateUserFieldFn, UserFormData, UserRecord, UserRole } from './types';

interface PermissionRule {
  title: string;
  desc: string;
}

function getUserPermissionMatrix(
  role: UserRole,
  currentStatus: string
): {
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
            { title: 'Catalog & Storefront Visibility', desc: 'Shop and all published products/services appear in buyer search and marketplace feeds.' },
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

export interface UserProfileTabProps {
  userData: UserRecord | null;
  formData: UserFormData;
  userRole: UserRole;
  isSeller: boolean;
  copiedField: string | null;
  onUpdateField: UpdateUserFieldFn;
  onCopy: (text: string, fieldName: string) => void;
  onOpenDeleteModal: () => void;
}

/**
 * Profile, security overrides, operational permissions policy, and identifiers tab.
 */
export function UserProfileTab({
  userData,
  formData,
  userRole,
  isSeller,
  copiedField,
  onUpdateField,
  onCopy,
  onOpenDeleteModal,
}: UserProfileTabProps) {
  const matrix = getUserPermissionMatrix(userRole, formData.accountStatus);
  const isActive = formData.accountStatus === 'active';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 space-y-6">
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
                onChange={(e) => onUpdateField('fullName', e.target.value)}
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
                onChange={(e) => onUpdateField('email', e.target.value)}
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
                onChange={(e) => onUpdateField('phone', e.target.value)}
                className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
                placeholder="+91..."
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">
                City / Location
              </label>
              <input
                type="text"
                value={formData.city}
                onChange={(e) => onUpdateField('city', e.target.value)}
                className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
                placeholder="e.g. Mumbai, New Delhi"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-zinc-700 mb-1">
                State / Province
              </label>
              <input
                type="text"
                value={formData.state}
                onChange={(e) => onUpdateField('state', e.target.value)}
                className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
                placeholder="e.g. Maharashtra, Delhi"
              />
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
                onClick={() => onUpdateField('emailVerified', !formData.emailVerified)}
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
                onClick={() => onUpdateField('phoneVerified', !formData.phoneVerified)}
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

        {/* Platform Governance & Operational Permissions Policy Card */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-zinc-100 pb-4">
            <div className="flex items-center gap-2.5">
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-xl font-bold text-white shadow-xs ${
                  isActive ? 'bg-emerald-600' : 'bg-amber-600'
                }`}
              >
                {isActive ? <ShieldCheck className="h-5 w-5" /> : <ShieldAlert className="h-5 w-5" />}
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-zinc-900">
                  Platform Governance & Operational Permissions Policy
                </h3>
                <p className="text-xs text-zinc-500">
                  Enforced capabilities for{' '}
                  <span className="font-semibold text-zinc-700 capitalize">
                    {isSeller ? 'Seller (seller1)' : 'Buyer (buyer2)'}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide ${
                  isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    isActive ? 'bg-emerald-600 animate-pulse' : 'bg-amber-600'
                  }`}
                />
                Policy Enforced: {formData.accountStatus}
              </span>
            </div>
          </div>

          <p className="text-xs sm:text-sm font-medium text-zinc-600 bg-zinc-50 p-3 rounded-xl border border-zinc-100">
            <Info className="inline h-4 w-4 text-zinc-500 mr-1.5 -mt-0.5" />
            {matrix.summary}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            {/* Authorized Operations */}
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

            {/* Restricted Operations */}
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
                    onClick={() => onCopy(userData.seller_id || '', 'sid')}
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
                    onClick={() => onCopy(userData.buyer_id || '', 'bid')}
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
                    onClick={() => onCopy(userData.user_id || '', 'uid')}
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
                    onClick={() => onCopy(userData.shop_id || '', 'shid')}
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
            onClick={onOpenDeleteModal}
            className="w-full rounded-xl bg-red-600 py-2 text-xs font-semibold text-white hover:bg-red-700 transition-colors shadow-xs cursor-pointer"
          >
            Delete Account
          </button>
        </div>
      </div>
    </div>
  );
}

