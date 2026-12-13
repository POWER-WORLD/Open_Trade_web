'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { useAuth } from '@/contexts/AuthContext';
import { apiRequest, isAbortError } from '@/services/apiClient';
import { useToast } from '@/components/ui/use-toast';
import { PageHeader } from '@/components/common/PageHeader';
import type {
  ComplianceCompletenessPayload,
  TierProfile,
} from '@/types/businessCompliance';
import type { LucideIcon } from 'lucide-react';
import { 
  User, 
  Store, 
  Building2, 
  CreditCard, 
  Shield, 
  Mail, 
  Phone, 
  MapPin, 
  Calendar,
  CheckCircle,
  XCircle,
  AlertCircle,
  ChevronRight,
  UserCheck,
  UserX,
  Building,
  Landmark,
  Wallet,
  Link
} from 'lucide-react';

type BadgeVariant = 'success' | 'warning' | 'error' | 'info' | 'default';

interface AddressData {
  address_line_1?: string;
  address_line_2?: string;
  address_city?: string;
  address_state?: string;
  address_country?: string;
  address_pin_code?: string;
  full_address?: string;
  fullAddressLine?: string;
  fullAddress?: string;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;
  pincode?: string;
  shop_pin_code?: string;
  [key: string]: unknown;
}

interface OperatingHoursData {
  opening_time?: string;
  closing_time?: string;
  working_days?: string | string[];
  holiday_mode?: boolean;
  openingTime?: string;
  closingTime?: string;
  workingDays?: string | string[];
  [key: string]: unknown;
}

interface SocialMediaLink {
  name?: string;
  platform?: string;
  url?: string;
  link?: string;
  [key: string]: unknown;
}

interface ProfileData {
  seller_full_name?: string;
  seller_email?: string;
  seller_phone_number?: string;
  seller_profile_image?: string | null;
  seller_date_of_birth?: string;
  seller_gender?: string;
  seller_nationality?: string;
  gender?: string;
  nationality?: string;
  seller_short_bio?: string;
  seller_alternate_contact_number?: string;
  alternateContactNumber?: string;
  seller_personal_address?: AddressData | null;
  personal_social_links?: SocialMediaLink[] | string[];
  seller_social_media_links?: SocialMediaLink[] | string[];
  email_verified?: boolean;
  phone_verified?: boolean;
  emailVerified?: boolean;
  phoneVerified?: boolean;
  [key: string]: unknown;
}

interface ShopData {
  shop_name?: string;
  shop_type?: string;
  categories?: string | string[];
  subcategories?: string | string[];
  established_year?: string;
  platform_joined_date?: string | null;
  createdAt?: string | null;
  created_at?: string | null;
  business_email?: string;
  business_phone?: string;
  alternate_business_phone?: string;
  customer_support_numbers?: Array<{ label?: string; number?: string } | string>;
  customer_support_number?: string;
  business_social_links?: SocialMediaLink[] | string[];
  location_type?: string;
  store_address?: AddressData | null;
  storeAddress?: AddressData | null;
  operating_hours?: OperatingHoursData | null;
  operatingHours?: OperatingHoursData | null;
  holidayMode?: boolean;
  [key: string]: unknown;
}

interface BusinessSharedData {
  country?: string;
  countryCode?: string;
  shop_type?: string;
  categories?: string | string[];
  subcategories?: string | string[];
  seller_full_name?: string;
  fullName?: string;
  legalFullName?: string;
  shop_name?: string;
  seller_date_of_birth?: string;
  dateOfBirth?: string;
  businessLegalName?: string;
  shop_business_email?: string;
  businessContactEmail?: string;
  shop_business_phone?: string;
  businessContactPhone?: string;
  residentialAddress?: string;
  businessAddress?: string;
  [key: string]: unknown;
}

interface BankAccount {
  accountType?: string;
  accountHolderName?: string;
  bankName?: string;
  accountNumber?: string;
  ifscCode?: string;
  [key: string]: unknown;
}

interface PaymentDetails {
  bankAccounts?: BankAccount[];
  upi?: { idHolderName?: string; upiId?: string; qrCodeImage?: string };
  paypal?: { accountHolderName?: string; paypalId?: string };
  [key: string]: unknown;
}



const AccReviewPage: React.FC = () => {
  const { token } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [shop, setShop] = useState<ShopData | null>(null);
  const [businessSharedData, setBusinessSharedData] = useState<BusinessSharedData>({});
  const [businessDetails, setBusinessDetails] = useState<Record<string, unknown>>({});
  const [complianceCompleteness, setComplianceCompleteness] = useState<ComplianceCompletenessPayload | null>(null);
  const [tierProfile, setTierProfile] = useState<TierProfile | null>(null);
  const [paymentDetails, setPaymentDetails] = useState<PaymentDetails>({});

  const formatValue = (value: unknown): string => {
    if (value === null || value === undefined || value === '') return '—';
    if (Array.isArray(value)) return value.length > 0 ? value.join(', ') : '—';
    if (typeof value === 'object') return JSON.stringify(value);
    return String(value);
  };

  const formatAddress = (
    addressObj: AddressData | null | undefined,
    fallbackArray?: unknown[] | null
  ): string => {
    if (addressObj) {
      const fullLine =
        addressObj.full_address ||
        addressObj.fullAddressLine ||
        addressObj.fullAddress;
      if (fullLine) {
        return formatValue(fullLine);
      }

      const structuredParts = [
        addressObj.address_line_1,
        addressObj.address_line_2,
        addressObj.address_city || addressObj.city,
        addressObj.address_state || addressObj.state,
        addressObj.address_pin_code || addressObj.shop_pin_code || addressObj.postalCode || addressObj.pincode,
        addressObj.address_country || addressObj.country,
      ]
        .map((part) => (typeof part === 'string' ? part.trim() : ''))
        .filter(Boolean);

      if (structuredParts.length > 0) {
        return structuredParts.join(', ');
      }
    }
    if (fallbackArray && Array.isArray(fallbackArray)) {
      const filtered = fallbackArray.filter(Boolean);
      if (filtered.length > 0) return filtered.join(', ');
    }
    return '—';
  };

  const formatSupportNumbers = (
    numbers: unknown,
    fallbackSingle: unknown
  ): string => {
    if (Array.isArray(numbers) && numbers.length > 0) {
      const formatted = numbers
        .map((entry) => {
          if (typeof entry === 'string') return entry.trim();
          if (!entry || typeof entry !== 'object') return '';
          const rec = entry as { label?: string; number?: string };
          if (!rec.number) return '';
          return rec.label ? `${rec.label}: ${rec.number}` : rec.number;
        })
        .filter(Boolean);
      if (formatted.length > 0) return formatted.join(', ');
    }
    return fallbackSingle ? String(fallbackSingle) : '—';
  };

  const formatPersonalSocialMediaLinks = (links: unknown): string => {
    if (!Array.isArray(links) || links.length === 0) {
      return '—';
    }

    return links
      .map((entry) => {
        if (typeof entry === 'string') {
          return entry;
        }

        if (!entry || typeof entry !== 'object') {
          return '';
        }

        const name = entry.name || entry.platform || 'Social';
        const url = entry.url || entry.link || '';

        return url ? `${name}: ${url}` : '';
      })
      .filter(Boolean)
      .join(', ') || '—';
  };

  const businessLicenseEntries = useMemo(() => {
    const rawLicenses = businessDetails?.licenses;
    if (!rawLicenses || typeof rawLicenses !== 'object' || Array.isArray(rawLicenses)) {
      return [];
    }
    return Object.entries(rawLicenses as Record<string, Record<string, unknown>>).filter(
      ([, entry]) => Boolean(entry?.licenseNumber || entry?.fileUrl)
    );
  }, [businessDetails]);

  const hiddenCoreFieldsSet = useMemo(
    () => new Set(tierProfile?.hiddenCoreFields || []),
    [tierProfile?.hiddenCoreFields]
  );

  const businessExtraEntries = useMemo(
    () =>
      Object.entries(businessDetails || {}).filter(([key, value]) => {
        if (
          ['licenses', 'certificates', 'customComplianceDeclarations', 'authorizedSignatory'].includes(
            key
          ) ||
          hiddenCoreFieldsSet.has(key)
        ) {
          return false;
        }
        if (value === null || value === undefined) return false;
        if (typeof value === 'string') return value.trim().length > 0;
        if (Array.isArray(value)) return value.length > 0;
        if (typeof value === 'object') return Object.keys(value).length > 0;
        return true;
      }),
    [businessDetails, hiddenCoreFieldsSet]
  );

  const loadAllData = useCallback(async (signal?: AbortSignal) => {
    if (!token) return;

    setLoading(true);
    try {
      const [profileRes, shopRes, businessRes, paymentRes] = await Promise.all([
        apiRequest('/api/profile/me', { method: 'GET', token, signal }),
        apiRequest('/api/shop/me', { method: 'GET', token, signal }),
        apiRequest('/api/business-details/me', { method: 'GET', token, signal }),
        apiRequest('/api/profile/payment-details', { method: 'GET', token, signal })
      ]);
      if (signal?.aborted) return;

      setProfile(profileRes?.profile || null);
      setShop(shopRes?.shop || null);
      setBusinessSharedData(businessRes?.sharedData || {});
      setBusinessDetails(businessRes?.businessDetail || businessRes?.details || {});
      setComplianceCompleteness(businessRes?.complianceCompleteness || null);
      setTierProfile(businessRes?.complianceRequirements?.tierProfile || null);
      setPaymentDetails(paymentRes?.paymentDetails || paymentRes?.paymentMethodDetails || {});
    } catch (error) {
      if (isAbortError(error) || signal?.aborted) return;
      toast({
        title: 'Load Failed',
        description: (error as Error).message,
        variant: 'destructive'
      });
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, [token, toast]);

  useEffect(() => {
    const controller = new AbortController();
    loadAllData(controller.signal);
    return () => controller.abort();
  }, [loadAllData]);

  interface InfoRowProps { icon?: LucideIcon; label: string; value: unknown; isLast?: boolean; }
  const InfoRow = ({ icon: Icon, label, value, isLast = false }: InfoRowProps) => (
    <div className={`flex items-start gap-3 py-3 ${!isLast ? 'border-b border-gray-100' : ''}`}>
      {Icon && <Icon className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />}
      <div className="flex-1 min-w-0">
        <p className="text-xs text-gray-500 mb-0.5">{label}</p>
        <p className="text-sm font-medium text-gray-900 break-words">{formatValue(value)}</p>
      </div>
    </div>
  );

  interface SectionNumberProps { number: number | string; title: string; icon?: LucideIcon; badge?: { text: string; variant: BadgeVariant } }
  const SectionNumber = ({ number, title, icon: Icon, badge }: SectionNumberProps) => (
    <div className="flex items-center gap-3 mb-4">
      <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 font-bold text-sm shadow-sm">
        {number}
      </div>
      <div className="flex-1">
        <h2 className="text-base font-semibold text-gray-900 flex items-center gap-2">
          {Icon && <Icon className="w-5 h-5 text-amber-600" />}
          {title}
        </h2>
      </div>
      {badge && <Badge variant={badge.variant}>{badge.text}</Badge>}
    </div>
  );

  const VerificationBadge = ({ verified }: { verified?: boolean }) => {
    if (verified) {
      return (
        <span className="inline-flex items-center gap-1 text-xs text-green-600 bg-green-50 px-2 py-1 rounded-full">
          <CheckCircle className="w-3 h-3" /> Verified
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-xs text-red-600 bg-red-50 px-2 py-1 rounded-full">
        <XCircle className="w-3 h-3" /> Unverified
      </span>
    );
  };

  interface EmptyStateProps { message: string; icon?: LucideIcon; }
  const EmptyState = ({ message, icon: Icon }: EmptyStateProps) => (
    <div className="flex flex-col items-center justify-center py-8 text-gray-400">
      {Icon && <Icon className="w-12 h-12 mb-2 opacity-50" />}
      <p className="text-sm">{message}</p>
    </div>
  );

  return (
    <>
      <Helmet>
        <title>Account Review - Seller Dashboard</title>
      </Helmet>

      <div className="mx-auto w-full max-w-7xl space-y-6 pb-8">
        <PageHeader
          title="Account Review"
          subtitle="Review your complete account information across all sections in a consolidated, responsive dashboard layout."
          variant="simple"
          onRefresh={() => void loadAllData()}
          isRefreshing={loading}
        />

        {/* Info Banner */}
        <div className="flex items-start gap-3 rounded-2xl border border-sky-200 bg-sky-50/80 p-4 shadow-sm">
          <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-sky-800">
            <p className="font-medium mb-1">Review Your Information</p>
            <p className="text-sky-700/80">
              This page shows a consolidated view of your Profile, Shop/Space, Business Details, Bank Details, and Security settings. 
              Click the section headers to navigate to individual pages for editing.
            </p>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Profile Information */}
          <Card className="overflow-hidden rounded-3xl border-slate-200/80 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-xl">
            <CardHeader className="pb-2">
              <SectionNumber 
                number="1" 
                title="Profile Information" 
                icon={User}
                badge={{ text: 'Personal', variant: 'info' }}
              />
            </CardHeader>
            <CardContent className="pt-0">
              <div className="bg-gray-50 rounded-lg p-4 space-y-1">
                <InfoRow
                  icon={User}
                  label="Profile Photo"
                  value={profile?.seller_profile_image ? 'Uploaded' : 'Not uploaded'}
                />
                <InfoRow icon={User} label="Full Name" value={profile?.seller_full_name} />
                <InfoRow icon={Mail} label="Email Address" value={profile?.seller_email} />
                <InfoRow icon={Phone} label="Phone Number" value={profile?.seller_phone_number} />
                <InfoRow
                  icon={Calendar}
                  label="Date of Birth"
                  value={
                    typeof profile?.seller_date_of_birth === 'string' && profile.seller_date_of_birth.includes('T')
                      ? profile.seller_date_of_birth.split('T')[0]
                      : profile?.seller_date_of_birth
                  }
                />
                <InfoRow icon={User} label="Gender" value={profile?.seller_gender || profile?.gender} />
                <InfoRow icon={Building} label="Nationality" value={profile?.seller_nationality || profile?.nationality} />
                <InfoRow icon={User} label="Personal Bio" value={profile?.seller_short_bio} />
                <InfoRow
                  icon={Phone}
                  label="Alternate Contact"
                  value={profile?.seller_alternate_contact_number || profile?.alternateContactNumber}
                />
                <InfoRow
                  icon={MapPin}
                  label="Address"
                  value={formatAddress(profile?.seller_personal_address)}
                />
                <InfoRow
                  icon={Link}
                  label="Personal Social Media Links"
                  value={formatPersonalSocialMediaLinks(
                    profile?.personal_social_links || profile?.seller_social_media_links
                  )}
                  isLast
                />
              </div>
              
              {/* Verification Status */}
              <div className="mt-4 pt-4 border-t border-gray-100">
                <p className="text-xs text-gray-500 mb-2">Verification Status</p>
                <div className="flex flex-wrap gap-3">
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-gray-400" />
                    <span className="text-xs text-gray-600">Email:</span>
                    <VerificationBadge verified={profile?.email_verified ?? profile?.emailVerified} />
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-gray-400" />
                    <span className="text-xs text-gray-600">Phone:</span>
                    <VerificationBadge verified={profile?.phone_verified ?? profile?.phoneVerified} />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Shop / Space Information */}
          <Card className="overflow-hidden rounded-3xl border-slate-200/80 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-xl">
            <CardHeader className="pb-2">
              <SectionNumber 
                number="2" 
                title="Shop Information" 
                icon={Store}
                badge={shop?.shop_name ? { text: shop?.shop_type || 'Active', variant: 'success' } : { text: 'Not Set', variant: 'warning' }}
              />
            </CardHeader>
            <CardContent className="pt-0">
              <div className="bg-gray-50 rounded-lg p-4 space-y-1">
                <InfoRow icon={Store} label="Space / Shop Name" value={shop?.shop_name} />
                <InfoRow icon={Building2} label="Space Type" value={shop?.shop_type} />
                <InfoRow icon={Building2} label="Categories" value={shop?.categories} />
                <InfoRow icon={Building2} label="Subcategories" value={shop?.subcategories} />
                <InfoRow icon={Calendar} label="Established Year" value={shop?.established_year} />
                <InfoRow
                  icon={Calendar}
                  label="Platform Joined Date"
                  value={(() => {
                    const rawDate =
                      shop?.platform_joined_date ||
                      shop?.createdAt ||
                      shop?.created_at ||
                      profile?.created_at;
                    if (!rawDate) return undefined;
                    const parsed = new Date(String(rawDate));
                    return Number.isNaN(parsed.getTime())
                      ? undefined
                      : parsed.toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        });
                  })()}
                />
                <InfoRow icon={Mail} label="Business Email" value={shop?.business_email} />
                <InfoRow icon={Phone} label="Business Phone" value={shop?.business_phone} />
                <InfoRow
                  icon={Phone}
                  label="Alternate Business Contact"
                  value={shop?.alternate_business_phone}
                />
                <InfoRow
                  icon={Phone}
                  label="Customer Support Numbers"
                  value={formatSupportNumbers(
                    shop?.customer_support_numbers,
                    shop?.customer_support_number
                  )}
                />
                <InfoRow
                  icon={Link}
                  label="Business Social Media Links"
                  value={formatPersonalSocialMediaLinks(shop?.business_social_links)}
                />
                <InfoRow icon={MapPin} label="Location Type" value={shop?.location_type} />
                <InfoRow
                  icon={MapPin}
                  label="Store Address"
                  value={formatAddress(
                    shop?.store_address || shop?.storeAddress,
                    [
                      (shop?.store_address || shop?.storeAddress)?.city,
                      (shop?.store_address || shop?.storeAddress)?.state,
                      (shop?.store_address || shop?.storeAddress)?.country,
                      ((shop?.store_address || shop?.storeAddress) as any)?.shop_pin_code ||
                        (shop?.store_address || shop?.storeAddress)?.pincode,
                    ]
                  )}
                  isLast
                />
              </div>

              {/* Operating Hours */}
              {(() => {
                const operatingHours = shop?.operating_hours || shop?.operatingHours;
                const openingTime = operatingHours?.opening_time || operatingHours?.openingTime;
                const closingTime = operatingHours?.closing_time || operatingHours?.closingTime;
                const workingDays = operatingHours?.working_days || operatingHours?.workingDays;
                const holidayMode = Boolean(operatingHours?.holiday_mode ?? shop?.holidayMode);

                if (!openingTime && !closingTime && !workingDays && !holidayMode) {
                  return null;
                }

                return (
                  <div className="mt-4 pt-4 border-t border-gray-100">
                    <p className="text-xs text-gray-500 mb-2">Operating Hours</p>
                    <div className="flex flex-wrap gap-4 text-sm">
                      <div>
                        <span className="text-gray-500">Opening:</span>{' '}
                        <span className="font-medium">{formatValue(openingTime)}</span>
                      </div>
                      <div>
                        <span className="text-gray-500">Closing:</span>{' '}
                        <span className="font-medium">{formatValue(closingTime)}</span>
                      </div>
                      <div>
                        <span className="text-gray-500">Working Days:</span>{' '}
                        <span className="font-medium">{formatValue(workingDays)}</span>
                      </div>
                      {holidayMode && <Badge variant="warning">Holiday Mode</Badge>}
                    </div>
                  </div>
                );
              })()}
            </CardContent>
          </Card>

          {/* Business Details */}
          <Card className="overflow-hidden rounded-3xl border-slate-200/80 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-xl lg:col-span-2">
            <CardHeader className="pb-2">
              <SectionNumber 
                number="3" 
                title="Business Details & Legal Compliance" 
                icon={Building2}
                badge={{
                  text:
                    complianceCompleteness?.percentage !== undefined
                      ? `${complianceCompleteness.percentage}% Ready`
                      : 'Legal',
                  variant:
                    complianceCompleteness?.percentage === 100
                      ? 'success'
                      : 'warning',
                }}
              />
            </CardHeader>
            <CardContent className="pt-0">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="bg-gray-50 rounded-lg p-4">
                  <InfoRow icon={Building} label="Jurisdiction" value={businessSharedData?.countryCode || businessSharedData?.country} isLast />
                </div>
                {tierProfile && (
                  <div className="bg-amber-50/60 border border-amber-200/70 rounded-lg p-4">
                    <InfoRow icon={Shield} label="Compliance Tier" value={tierProfile.tierLabel} isLast />
                  </div>
                )}
                <div className="bg-gray-50 rounded-lg p-4">
                  <InfoRow icon={Building2} label="Seller Categories" value={businessSharedData?.categories} isLast />
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <InfoRow icon={User} label="Personal Seller Name" value={businessSharedData?.seller_full_name || businessSharedData?.fullName} isLast />
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <InfoRow icon={Store} label="Storefront / Space Name" value={businessSharedData?.shop_name || businessSharedData?.businessLegalName} isLast />
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <InfoRow icon={Mail} label="Business Contact Email" value={businessSharedData?.shop_business_email || businessSharedData?.businessContactEmail} isLast />
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <InfoRow icon={Phone} label="Business Contact Phone" value={businessSharedData?.shop_business_phone || businessSharedData?.businessContactPhone} isLast />
                </div>
                <div className="bg-gray-50 rounded-lg p-4 md:col-span-2 lg:col-span-3">
                  <InfoRow icon={MapPin} label="Business Address" value={businessSharedData?.businessAddress || businessSharedData?.residentialAddress} isLast />
                </div>
              </div>

              {businessLicenseEntries.length > 0 && (
                <div className="mt-4 pt-4 border-t border-gray-100">
                  <p className="text-sm font-medium text-gray-900 mb-3 flex items-center gap-2">
                    <ChevronRight className="w-4 h-4" />
                    Statutory Licenses &amp; Certifications ({businessLicenseEntries.length})
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {businessLicenseEntries.map(([code, entry]) => (
                      <div key={code} className="bg-amber-50/50 border border-amber-200/70 rounded-lg p-3">
                        <p className="text-xs font-semibold text-amber-900 mb-1">{code}</p>
                        <p className="text-sm font-medium text-gray-900">
                          {formatValue(entry?.licenseNumber || (entry?.fileUrl ? 'Document Uploaded' : '—'))}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Additional Business Fields */}
              {businessExtraEntries.length > 0 && (
                <div className="mt-4 pt-4 border-t border-gray-100">
                  <p className="text-sm font-medium text-gray-900 mb-3 flex items-center gap-2">
                    <ChevronRight className="w-4 h-4" />
                    Core Entity, Tax &amp; Compliance Fields
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {businessExtraEntries.map(([key, value]) => (
                      <div key={key} className="bg-gray-50 rounded-lg p-3">
                        <p className="text-xs text-gray-500 mb-1">{key}</p>
                        <p className="text-sm font-medium text-gray-900 break-words">{formatValue(value)}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {businessExtraEntries.length === 0 && businessLicenseEntries.length === 0 && (
                <div className="mt-4 pt-4 border-t border-gray-100">
                  <EmptyState message="No business compliance details saved yet" icon={Building2} />
                </div>
              )}
            </CardContent>
          </Card>

          {/* Bank / Payment Details */}
          <Card className="overflow-hidden rounded-3xl border-slate-200/80 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-xl">
            <CardHeader className="pb-2">
              <SectionNumber 
                number="4" 
                title="Bank / Payment Details" 
                icon={CreditCard}
                badge={{ text: 'Financial', variant: 'success' }}
              />
            </CardHeader>
            <CardContent className="pt-0">
              {/* Bank Accounts */}
              <div className="mb-4">
                <p className="text-sm font-medium text-gray-900 mb-3 flex items-center gap-2">
                  <Landmark className="w-4 h-4 text-gray-500" />
                  Bank Accounts
                </p>
                {Array.isArray(paymentDetails?.bankAccounts) && paymentDetails.bankAccounts.length > 0 ? (
                  <div className="space-y-3">
                    {paymentDetails.bankAccounts.map((account, index) => (
                      <div key={`bank-${index}`} className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-4 border border-blue-100">
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-xs font-medium text-blue-800 uppercase tracking-wide">
                            Bank Account {index + 1}
                          </span>
                          <Badge variant="info">{formatValue(account?.accountType)}</Badge>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                          <div>
                            <p className="text-xs text-gray-500">Account Holder</p>
                            <p className="font-medium text-gray-900">{formatValue(account?.accountHolderName)}</p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500">Bank Name</p>
                            <p className="font-medium text-gray-900">{formatValue(account?.bankName)}</p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500">Account Number</p>
                            <p className="font-medium text-gray-900 font-mono">{formatValue(account?.accountNumber)}</p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500">IFSC Code</p>
                            <p className="font-medium text-gray-900 font-mono">{formatValue(account?.ifscCode)}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="bg-gray-50 rounded-lg p-6">
                    <EmptyState message="No bank accounts saved" icon={Landmark} />
                  </div>
                )}
              </div>

              {/* UPI Details */}
              <div className="mb-4 pt-4 border-t border-gray-100">
                <p className="text-sm font-medium text-gray-900 mb-3 flex items-center gap-2">
                  <Wallet className="w-4 h-4 text-gray-500" />
                  UPI / Digital Payments
                </p>
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-xs text-gray-500">UPI ID Holder</p>
                      <p className="font-medium text-gray-900">{formatValue(paymentDetails?.upi?.idHolderName)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">UPI ID</p>
                      <p className="font-medium text-gray-900 font-mono">{formatValue(paymentDetails?.upi?.upiId)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">UPI QR Code</p>
                      <p className="font-medium">
                        {paymentDetails?.upi?.qrCodeImage ? (
                          <span className="text-green-600 flex items-center gap-1">
                            <CheckCircle className="w-4 h-4" /> Uploaded
                          </span>
                        ) : (
                          <span className="text-gray-400 flex items-center gap-1">
                            <XCircle className="w-4 h-4" /> Not Uploaded
                          </span>
                        )}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">PayPal Holder</p>
                      <p className="font-medium text-gray-900">{formatValue(paymentDetails?.paypal?.accountHolderName)}</p>
                    </div>
                    <div className="sm:col-span-2">
                      <p className="text-xs text-gray-500">PayPal ID</p>
                      <p className="font-medium text-gray-900 font-mono">{formatValue(paymentDetails?.paypal?.paypalId)}</p>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Security Summary */}
          <Card className="overflow-hidden rounded-3xl border-slate-200/80 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-xl">
            <CardHeader className="pb-2">
              <SectionNumber 
                number="5" 
                title="Security Summary" 
                icon={Shield}
                badge={{ text: 'Account', variant: 'info' }}
              />
            </CardHeader>
            <CardContent className="pt-0">
              <div className="bg-gray-50 rounded-lg p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${(profile?.email_verified ?? profile?.emailVerified) ? 'bg-green-100' : 'bg-red-100'}`}>
                      <Mail className={`w-5 h-5 ${(profile?.email_verified ?? profile?.emailVerified) ? 'text-green-600' : 'text-red-600'}`} />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">Email Verification</p>
                      <p className="text-xs text-gray-500">{formatValue(profile?.seller_email)}</p>
                    </div>
                  </div>
                  <VerificationBadge verified={profile?.email_verified ?? profile?.emailVerified} />
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${(profile?.phone_verified ?? profile?.phoneVerified) ? 'bg-green-100' : 'bg-red-100'}`}>
                      <Phone className={`w-5 h-5 ${(profile?.phone_verified ?? profile?.phoneVerified) ? 'text-green-600' : 'text-red-600'}`} />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">Phone Verification</p>
                      <p className="text-xs text-gray-500">{formatValue(profile?.seller_phone_number)}</p>
                    </div>
                  </div>
                  <VerificationBadge verified={profile?.phone_verified ?? profile?.phoneVerified} />
                </div>

                <div className="pt-4 border-t border-gray-200">
                  <div className="flex items-center gap-2 text-xs text-gray-500">
                    <AlertCircle className="w-4 h-4" />
                    <span>Login sessions/history are not available from current backend endpoints.</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Footer Action */}
        <div className="flex flex-col items-center justify-between gap-4 border-t border-slate-200 pt-6 sm:flex-row">
          <p className="text-sm text-slate-500">
            Need to make changes? Visit the individual settings pages to update your information.
          </p>
          <Button type="button" disabled className="gap-2 rounded-xl">
            <UserCheck className="w-4 h-4" />
            Review Only (Edit from individual settings pages)
          </Button>
        </div>
      </div>
    </>
  );
};

export default AccReviewPage;

