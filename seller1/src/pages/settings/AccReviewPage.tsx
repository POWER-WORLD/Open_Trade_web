import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { useAuth } from '@/contexts/AuthContext';
import { apiRequest } from '@/services/apiClient';
import { useToast } from '@/components/ui/use-toast';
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
  RefreshCw,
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
  fullAddressLine?: string;
  fullAddress?: string;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;
  pincode?: string;
  [key: string]: unknown;
}

interface OperatingHoursData {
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
  fullName?: string;
  emailAddress?: string;
  phoneNumber?: string;
  dateOfBirth?: string;
  gender?: string;
  nationality?: string;
  alternateContactNumber?: string;
  address?: AddressData | null;
  personalSocialMediaLinks?: SocialMediaLink[] | string[];
  socialMediaLinks?: SocialMediaLink[] | string[];
  emailVerified?: boolean;
  phoneVerified?: boolean;
  [key: string]: unknown;
}

interface ShopData {
  spaceName?: string;
  spaceType?: string;
  categories?: string | string[];
  subcategories?: string | string[];
  establishedYear?: string;
  businessEmail?: string;
  businessPhone?: string;
  customerSupportNumber?: string;
  locationType?: string;
  storeAddress?: AddressData | null;
  operatingHours?: OperatingHoursData | null;
  holidayMode?: boolean;
  [key: string]: unknown;
}

interface BusinessSharedData {
  country?: string;
  sellerCategory?: string | string[];
  fullName?: string;
  legalFullName?: string;
  dateOfBirth?: string;
  businessLegalName?: string;
  businessContactEmail?: string;
  businessContactPhone?: string;
  residentialAddress?: string;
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
  const [paymentDetails, setPaymentDetails] = useState<PaymentDetails>({});

  const formatValue = (value: unknown): string => {
    if (value === null || value === undefined || value === '') return '—';
    if (Array.isArray(value)) return value.length > 0 ? value.join(', ') : '—';
    if (typeof value === 'object') return JSON.stringify(value);
    return String(value);
  };

  const formatAddress = (addressObj: AddressData | null | undefined, fallbackArray: unknown[] | null | undefined): string => {
    if (addressObj?.fullAddressLine || addressObj?.fullAddress) {
      return formatValue(addressObj.fullAddressLine || addressObj.fullAddress);
    }
    if (fallbackArray && Array.isArray(fallbackArray)) {
      return fallbackArray.filter(Boolean).join(', ');
    }
    return '—';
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

  const businessExtraEntries = useMemo(
    () =>
      Object.entries(businessDetails || {}).filter(([, value]) => {
        if (value === null || value === undefined) return false;
        if (typeof value === 'string') return value.trim().length > 0;
        if (Array.isArray(value)) return value.length > 0;
        if (typeof value === 'object') return Object.keys(value).length > 0;
        return true;
      }),
    [businessDetails]
  );

  const loadAllData = useCallback(async () => {
    if (!token) return;

    setLoading(true);
    try {
      const [profileRes, shopRes, businessRes, paymentRes] = await Promise.all([
        apiRequest('/api/profile/me', { method: 'GET', token }),
        apiRequest('/api/shop/me', { method: 'GET', token }),
        apiRequest('/api/business-details/me', { method: 'GET', token }),
        apiRequest('/api/profile/payment-details', { method: 'GET', token })
      ]);

      setProfile(profileRes?.profile || null);
      setShop(shopRes?.shop || null);
      setBusinessSharedData(businessRes?.sharedData || {});
      setBusinessDetails(businessRes?.businessDetail || businessRes?.details || {});
      setPaymentDetails(paymentRes?.paymentDetails || paymentRes?.paymentMethodDetails || {});
    } catch (error) {
      toast({
        title: 'Load Failed',
        description: (error as Error).message,
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  }, [token, toast]);

  useEffect(() => {
    loadAllData();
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
      <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 text-white font-bold text-sm shadow-sm">
        {number}
      </div>
      <div className="flex-1">
        <h2 className="text-base font-semibold text-gray-900 flex items-center gap-2">
          {Icon && <Icon className="w-5 h-5 text-blue-600" />}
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

  // if (loading) {
  //   return (
  //     <>
  //       <Helmet>
  //         <title>Account Review - Seller Dashboard</title>
  //       </Helmet>
  //       <div className="flex items-center justify-center min-h-[400px]">
  //         <div className="flex flex-col items-center gap-3">
  //           <LoadingSpinner size="lg" />
  //           <p className="text-sm text-gray-500">Loading account review...</p>
  //         </div>
  //       </div>
  //     </>
  //   );
  // }

  return (
    <>
      <Helmet>
        <title>Account Review - Seller Dashboard</title>
      </Helmet>

      <div className="mx-auto w-full max-w-7xl space-y-6 pb-8">
        {/* Header Section */}
        <div className="relative overflow-hidden rounded-3xl border border-blue-200/50 bg-gradient-to-br from-white via-blue-50 to-blue-600 px-6 py-8 shadow-[0_24px_80px_rgba(59,130,246,0.15)] sm:px-8">
          <div className="absolute -right-24 -top-24 h-56 w-56 rounded-full bg-blue-400/10 blur-3xl" />
          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-200/30 bg-blue-50/40 px-3 py-1 text-xs font-medium text-blue-700/80 backdrop-blur">
                <User className="h-3.5 w-3.5" />
                Read-only account summary
              </div>
              <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">Account Review</h1>
              <p className="max-w-2xl text-sm leading-6 text-slate-700 sm:text-base">
                Review your complete account information across all sections in a consolidated, responsive dashboard layout.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={loadAllData}
              disabled={loading}
              className="gap-2 rounded-xl border-blue-300 bg-blue-500 text-white shadow-md hover:bg-blue-600"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>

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
                <InfoRow icon={User} label="Full Name" value={profile?.fullName} />
                <InfoRow icon={Mail} label="Email Address" value={profile?.emailAddress} />
                <InfoRow icon={Phone} label="Phone Number" value={profile?.phoneNumber} />
                <InfoRow icon={Calendar} label="Date of Birth" value={profile?.dateOfBirth} />
                <InfoRow icon={User} label="Gender" value={profile?.gender} />
                <InfoRow icon={Building} label="Nationality" value={profile?.nationality} />
                <InfoRow icon={Phone} label="Alternate Contact" value={profile?.alternateContactNumber} />
                <InfoRow icon={MapPin} label="Address" value={formatAddress(profile?.address, [profile?.address?.city, profile?.address?.state, profile?.address?.country, profile?.address?.postalCode])} />
                <InfoRow
                  icon={Link}
                  label="Personal Social Media Links"
                  value={formatPersonalSocialMediaLinks(profile?.personalSocialMediaLinks || profile?.socialMediaLinks)}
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
                    <VerificationBadge verified={profile?.emailVerified} />
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-gray-400" />
                    <span className="text-xs text-gray-600">Phone:</span>
                    <VerificationBadge verified={profile?.phoneVerified} />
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
                title="Shop / Space Information" 
                icon={Store}
                badge={shop?.spaceName ? { text: shop.spaceType || 'Active', variant: 'success' } : { text: 'Not Set', variant: 'warning' }}
              />
            </CardHeader>
            <CardContent className="pt-0">
              <div className="bg-gray-50 rounded-lg p-4 space-y-1">
                <InfoRow icon={Store} label="Space Name" value={shop?.spaceName} />
                <InfoRow icon={Building2} label="Space Type" value={shop?.spaceType} />
                <InfoRow icon={Building2} label="Categories" value={shop?.categories} />
                <InfoRow icon={Building2} label="Subcategories" value={shop?.subcategories} />
                <InfoRow icon={Calendar} label="Established Year" value={shop?.establishedYear} />
                <InfoRow icon={Mail} label="Business Email" value={shop?.businessEmail} />
                <InfoRow icon={Phone} label="Business Phone" value={shop?.businessPhone} />
                <InfoRow icon={Phone} label="Support Number" value={shop?.customerSupportNumber} />
                <InfoRow icon={MapPin} label="Location Type" value={shop?.locationType} />
                <InfoRow icon={MapPin} label="Store Address" value={formatAddress(shop?.storeAddress, [shop?.storeAddress?.city, shop?.storeAddress?.state, shop?.storeAddress?.country, shop?.storeAddress?.pincode])} isLast />
              </div>

              {/* Operating Hours */}
              {(shop?.operatingHours?.openingTime || shop?.operatingHours?.closingTime) && (
                <div className="mt-4 pt-4 border-t border-gray-100">
                  <p className="text-xs text-gray-500 mb-2">Operating Hours</p>
                  <div className="flex flex-wrap gap-4 text-sm">
                    <div>
                      <span className="text-gray-500">Opening:</span>{' '}
                      <span className="font-medium">{formatValue(shop?.operatingHours?.openingTime)}</span>
                    </div>
                    <div>
                      <span className="text-gray-500">Closing:</span>{' '}
                      <span className="font-medium">{formatValue(shop?.operatingHours?.closingTime)}</span>
                    </div>
                    <div>
                      <span className="text-gray-500">Working Days:</span>{' '}
                      <span className="font-medium">{formatValue(shop?.operatingHours?.workingDays)}</span>
                    </div>
                    {shop?.holidayMode && (
                      <Badge variant="warning">Holiday Mode</Badge>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Business Details */}
          <Card className="overflow-hidden rounded-3xl border-slate-200/80 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-xl lg:col-span-2">
            <CardHeader className="pb-2">
              <SectionNumber 
                number="3" 
                title="Business Details" 
                icon={Building2}
                badge={{ text: 'Legal', variant: 'info' }}
              />
            </CardHeader>
            <CardContent className="pt-0">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="bg-gray-50 rounded-lg p-4">
                  <InfoRow icon={Building} label="Country" value={businessSharedData?.country} isLast />
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <InfoRow icon={Building2} label="Seller Category" value={businessSharedData?.sellerCategory} isLast />
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <InfoRow icon={User} label="Legal Full Name" value={businessSharedData?.fullName || businessSharedData?.legalFullName} isLast />
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <InfoRow icon={Calendar} label="Date of Birth" value={businessSharedData?.dateOfBirth} isLast />
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <InfoRow icon={Building2} label="Business Legal Name" value={businessSharedData?.businessLegalName} isLast />
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <InfoRow icon={Mail} label="Business Contact Email" value={businessSharedData?.businessContactEmail} isLast />
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <InfoRow icon={Phone} label="Business Contact Phone" value={businessSharedData?.businessContactPhone} isLast />
                </div>
                <div className="bg-gray-50 rounded-lg p-4 md:col-span-2 lg:col-span-1">
                  <InfoRow icon={MapPin} label="Residential Address" value={businessSharedData?.residentialAddress} isLast />
                </div>
              </div>

              {/* Additional Business Fields */}
              {businessExtraEntries.length > 0 && (
                <div className="mt-4 pt-4 border-t border-gray-100">
                  <p className="text-sm font-medium text-gray-900 mb-3 flex items-center gap-2">
                    <ChevronRight className="w-4 h-4" />
                    Additional Business Fields
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {businessExtraEntries.map(([key, value]) => (
                      <div key={key} className="bg-gray-50 rounded-lg p-3">
                        <p className="text-xs text-gray-500 mb-1">{key}</p>
                        <p className="text-sm font-medium text-gray-900">{formatValue(value)}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {businessExtraEntries.length === 0 && (
                <div className="mt-4 pt-4 border-t border-gray-100">
                  <EmptyState message="No additional business details saved" icon={Building2} />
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
                    <div className={`p-2 rounded-lg ${profile?.emailVerified ? 'bg-green-100' : 'bg-red-100'}`}>
                      <Mail className={`w-5 h-5 ${profile?.emailVerified ? 'text-green-600' : 'text-red-600'}`} />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">Email Verification</p>
                      <p className="text-xs text-gray-500">{formatValue(profile?.emailAddress)}</p>
                    </div>
                  </div>
                  <VerificationBadge verified={profile?.emailVerified} />
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${profile?.phoneVerified ? 'bg-green-100' : 'bg-red-100'}`}>
                      <Phone className={`w-5 h-5 ${profile?.phoneVerified ? 'text-green-600' : 'text-red-600'}`} />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">Phone Verification</p>
                      <p className="text-xs text-gray-500">{formatValue(profile?.phoneNumber)}</p>
                    </div>
                  </div>
                  <VerificationBadge verified={profile?.phoneVerified} />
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

