'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { FormInput } from '@/components/ui/form-input';
import { FormSelect } from '@/components/ui/form-select';
import { CalendarSelect } from '@/components/ui/calendar-select';
import { Button } from '@/components/ui/button';
import { OTPInput } from '@/components/ui/otp-input';
import { FileUploadField } from '@/components/ui/file-upload-field';
import { useAuth } from '@/contexts/AuthContext';
import { apiRequest } from '@/services/apiClient';
import { useToast } from '@/components/ui/use-toast';
import { PageHeader } from '@/components/common/PageHeader';
import BaseModal from '@/components/common/BaseModal';
import { SocialLinksEditor } from '@/components/settings/SocialLinksEditor';
import {
  detectCurrentLocationDetails,
  formatGeolocationErrorMessage,
} from '@/lib/geolocation';
import {
  isValidEmailAddress,
  isValidPhoneNumber,
  normalizeSocialLinks,
  sanitizeSocialLinksPayload,
  validateSocialLinks,
  type SocialLinkItem,
} from '@/lib/socialLinks';
import { AlertCircle, CheckCircle2, Mail, MapPin, Phone, User } from 'lucide-react';

const MAX_PERSONAL_SOCIAL_LINKS = 5;
const MAX_BIO_LENGTH = 500;

const NATIONALITY_OPTIONS = [
  { value: '', label: 'Select Nationality' },
  { value: 'indian', label: 'Indian' },
  { value: 'us', label: 'United States' },
  { value: 'uk', label: 'United Kingdom' },
  { value: 'canada', label: 'Canada' },
  { value: 'australia', label: 'Australia' },
  { value: 'singapore', label: 'Singapore' },
  { value: 'dubai', label: 'United Arab Emirates' },
  { value: 'malaysia', label: 'Malaysia' },
  { value: 'thailand', label: 'Thailand' },
  { value: 'germany', label: 'Germany' },
  { value: 'france', label: 'France' },
  { value: 'japan', label: 'Japan' },
  { value: 'china', label: 'China' },
  { value: 'south_korea', label: 'South Korea' },
  { value: 'pakistan', label: 'Pakistan' },
  { value: 'bangladesh', label: 'Bangladesh' },
  { value: 'sri_lanka', label: 'Sri Lanka' },
  { value: 'nepal', label: 'Nepal' },
  { value: 'other', label: 'Other' },
];

const GENDER_OPTIONS = [
  { value: '', label: 'Select Gender' },
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'non_binary', label: 'Non-Binary' },
  { value: 'prefer_not_to_say', label: 'Prefer Not to Say' },
  { value: 'other', label: 'Other' },
];

const formatDateForInput = (val: unknown): string => {
  if (!val) return '';
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) return '';
    if (trimmed.includes('T')) return trimmed.split('T')[0];
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
    const parsed = new Date(trimmed);
    return !Number.isNaN(parsed.getTime()) ? parsed.toISOString().split('T')[0] : trimmed.slice(0, 10);
  }
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    return val.toISOString().split('T')[0];
  }
  return '';
};

interface PersonalProfileFormData {
  seller_full_name: string;
  seller_id: string;
  seller_profile_image: string | null;
  seller_email: string;
  seller_phone_number: string;
  seller_date_of_birth: string;
  seller_gender: string;
  seller_nationality: string;
  seller_short_bio: string;
  seller_alternate_contact_number: string;
  personal_social_links: SocialLinkItem[];
  addressCountry: string;
  addressState: string;
  addressCity: string;
  address_pin_code: string;
  address_line_1: string;
  addressLatitude: string;
  addressLongitude: string;
  addressAltitude: string;
}

const EMPTY_PROFILE_FORM: PersonalProfileFormData = {
  seller_full_name: '',
  seller_id: '',
  seller_profile_image: null,
  seller_email: '',
  seller_phone_number: '',
  seller_date_of_birth: '',
  seller_gender: '',
  seller_nationality: '',
  seller_short_bio: '',
  seller_alternate_contact_number: '',
  personal_social_links: [{ name: '', url: '' }],
  addressCountry: '',
  addressState: '',
  addressCity: '',
  address_pin_code: '',
  address_line_1: '',
  addressLatitude: '',
  addressLongitude: '',
  addressAltitude: '',
};

const VerificationBadge: React.FC<{ verified?: boolean }> = ({ verified }) => {
  if (verified) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
        Verified
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700 ring-1 ring-inset ring-rose-600/20">
      <AlertCircle className="h-3 w-3" aria-hidden="true" />
      Unverified
    </span>
  );
};

const mapApiProfileToForm = (profile: Record<string, any>): PersonalProfileFormData => {
  const personalAddress =
    profile.seller_personal_address || profile.personal_address || profile.address || {};
  const normalizedLinks = normalizeSocialLinks(
    profile.personal_social_links ||
      profile.seller_social_media_links ||
      profile.social_media_links ||
      profile.personalSocialMediaLinks,
    MAX_PERSONAL_SOCIAL_LINKS
  );

  return {
    seller_full_name: String(profile.seller_full_name || profile.full_name || ''),
    seller_id: String(profile.seller_id || profile.user_id || ''),
    seller_profile_image:
      typeof profile.seller_profile_image === 'string' && profile.seller_profile_image.trim()
        ? profile.seller_profile_image.trim()
        : null,
    seller_email: String(profile.seller_email || profile.email || ''),
    seller_phone_number: String(profile.seller_phone_number || profile.phone || ''),
    seller_date_of_birth: formatDateForInput(profile.seller_date_of_birth || profile.date_of_birth),
    seller_gender: String(profile.seller_gender || profile.gender || ''),
    seller_nationality: String(profile.seller_nationality || profile.nationality || ''),
    seller_short_bio: String(profile.seller_short_bio || profile.short_bio || ''),
    seller_alternate_contact_number: String(
      profile.seller_alternate_contact_number || profile.alternate_contact_number || ''
    ),
    personal_social_links: normalizedLinks.length > 0 ? normalizedLinks : [{ name: '', url: '' }],
    addressCountry: String(personalAddress.address_country || personalAddress.country || ''),
    addressState: String(personalAddress.address_state || personalAddress.state || ''),
    addressCity: String(personalAddress.address_city || personalAddress.city || ''),
    address_pin_code: String(
      personalAddress.address_pin_code || personalAddress.postalCode || ''
    ),
    address_line_1: String(
      personalAddress.address_line_1 ||
        personalAddress.fullAddressLine ||
        personalAddress.fullLine ||
        ''
    ),
    addressLatitude:
      personalAddress.latitude !== undefined && personalAddress.latitude !== null
        ? String(personalAddress.latitude)
        : '',
    addressLongitude:
      personalAddress.longitude !== undefined && personalAddress.longitude !== null
        ? String(personalAddress.longitude)
        : '',
    addressAltitude:
      personalAddress.altitude !== undefined && personalAddress.altitude !== null
        ? String(personalAddress.altitude)
        : '',
  };
};

const Profileinfo: React.FC = () => {
  const { currentUser, token, setCurrentUserData } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [savingSections, setSavingSections] = useState({
    personal: false,
    contacts: false,
    address: false,
  });
  const [locatingAddress, setLocatingAddress] = useState(false);
  const [formData, setFormData] = useState<PersonalProfileFormData>(EMPTY_PROFILE_FORM);
  const [initialFormData, setInitialFormData] = useState<PersonalProfileFormData>(EMPTY_PROFILE_FORM);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  // Verification status
  const [emailVerified, setEmailVerified] = useState(true);
  const [phoneVerified, setPhoneVerified] = useState(true);

  // Email OTP Update Modal
  const [emailUpdateModalOpen, setEmailUpdateModalOpen] = useState(false);
  const [newEmailVal, setNewEmailVal] = useState('');
  const [emailOtpSent, setEmailOtpSent] = useState(false);
  const [emailUpdateOtp, setEmailUpdateOtp] = useState('');
  const [emailUpdateOtpError, setEmailUpdateOtpError] = useState('');
  const [emailUpdateSubmitting, setEmailUpdateSubmitting] = useState(false);
  const [emailUpdateCountdown, setEmailUpdateCountdown] = useState(0);
  const [emailUpdateCanResend, setEmailUpdateCanResend] = useState(false);

  // Phone OTP Update Modal
  const [phoneUpdateModalOpen, setPhoneUpdateModalOpen] = useState(false);
  const [newPhoneVal, setNewPhoneVal] = useState('');
  const [phoneOtpSent, setPhoneOtpSent] = useState(false);
  const [phoneUpdateOtp, setPhoneUpdateOtp] = useState('');
  const [phoneUpdateOtpError, setPhoneUpdateOtpError] = useState('');
  const [phoneUpdateSubmitting, setPhoneUpdateSubmitting] = useState(false);
  const [phoneUpdateCountdown, setPhoneUpdateCountdown] = useState(0);
  const [phoneUpdateCanResend, setPhoneUpdateCanResend] = useState(false);

  const setField =
    (field: keyof PersonalProfileFormData) =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement> | { target: { value: string | string[] } }) => {
      const rawValue = event.target.value;
      const value = Array.isArray(rawValue) ? rawValue[0] || '' : rawValue;
      setFormData((prev) => ({ ...prev, [field]: value }));
      if (validationErrors[field]) {
        setValidationErrors((prev) => ({ ...prev, [field]: '' }));
      }
    };

  useEffect(() => {
    if (emailUpdateCountdown <= 0) {
      setEmailUpdateCanResend(true);
      return;
    }
    const timer = setInterval(() => setEmailUpdateCountdown((prev) => prev - 1), 1000);
    return () => clearInterval(timer);
  }, [emailUpdateCountdown]);

  useEffect(() => {
    if (phoneUpdateCountdown <= 0) {
      setPhoneUpdateCanResend(true);
      return;
    }
    const timer = setInterval(() => setPhoneUpdateCountdown((prev) => prev - 1), 1000);
    return () => clearInterval(timer);
  }, [phoneUpdateCountdown]);

  const hasUnsavedChanges = useMemo(
    () => JSON.stringify(formData) !== JSON.stringify(initialFormData),
    [formData, initialFormData]
  );

  const hasUnsavedChangesRef = useRef(hasUnsavedChanges);
  hasUnsavedChangesRef.current = hasUnsavedChanges;

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (hasUnsavedChangesRef.current) {
        event.preventDefault();
        event.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, []);

  const applyLoadedProfile = useCallback((profile: Record<string, any>) => {
    const mapped = mapApiProfileToForm(profile);
    setFormData(mapped);
    setInitialFormData(mapped);
    setEmailVerified(profile.email_verified !== false && profile.emailVerified !== false);
    setPhoneVerified(profile.phone_verified !== false && profile.phoneVerified !== false);
  }, []);

  const loadProfile = useCallback(
    async (showSuccessToast = false) => {
      if (!token) return;
      try {
        setLoading(true);
        const response = (await apiRequest('/api/profile/me', {
          method: 'GET',
          token,
        })) as { profile?: Record<string, any> };
        const profile = response?.profile || {};
        applyLoadedProfile(profile);
        if (showSuccessToast) {
          toast({ title: 'Refreshed', description: 'Personal profile refreshed successfully.' });
        }
      } catch (error) {
        toast({
          title: 'Load failed',
          description: (error as Error).message,
          variant: 'destructive',
        });
      } finally {
        setLoading(false);
      }
    },
    [applyLoadedProfile, toast, token]
  );

  useEffect(() => {
    void loadProfile(false);
  }, [loadProfile]);

  const handleUseCurrentLocation = async () => {
    setLocatingAddress(true);
    try {
      const detected = await detectCurrentLocationDetails();
      setFormData((prev) => ({
        ...prev,
        addressCountry: detected.country || prev.addressCountry,
        addressState: detected.state || prev.addressState,
        addressCity: detected.city || prev.addressCity,
        address_pin_code: detected.postalCode || prev.address_pin_code,
        address_line_1: detected.displayName || prev.address_line_1,
        addressLatitude: String(detected.latitude),
        addressLongitude: String(detected.longitude),
        addressAltitude:
          detected.altitude !== null ? String(detected.altitude) : prev.addressAltitude,
      }));
      toast({
        title: 'Location detected',
        description: 'Personal address updated from your current location.',
      });
    } catch (error) {
      toast({
        title: 'Location failed',
        description: formatGeolocationErrorMessage(error),
        variant: 'destructive',
      });
    } finally {
      setLocatingAddress(false);
    }
  };

  const resetFormData = () => {
    setFormData(initialFormData);
    setValidationErrors({});
    toast({ title: 'Reset', description: 'Form reset to last saved values.' });
  };

  const handleSavePersonal = async () => {
    if (!token) return;

    const errors: Record<string, string> = {};
    if (!formData.seller_full_name.trim()) {
      errors.seller_full_name = 'Full name is required.';
    }

    const dobTrimmed = formData.seller_date_of_birth.trim();
    if (dobTrimmed) {
      const todayIso = new Date().toISOString().split('T')[0];
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dobTrimmed) || dobTrimmed < '1900-01-01' || dobTrimmed > todayIso) {
        errors.seller_date_of_birth = 'Date of birth must be a valid date between 1900-01-01 and today.';
      }
    }

    const nationalityTrimmed = formData.seller_nationality.trim();
    if (nationalityTrimmed && (nationalityTrimmed.length < 2 || nationalityTrimmed.length > 80)) {
      errors.seller_nationality = 'Nationality must be between 2 and 80 characters.';
    }

    if (Object.keys(errors).length > 0) {
      setValidationErrors((prev) => ({ ...prev, ...errors }));
      toast({
        title: 'Validation failed',
        description: 'Please fix the highlighted personal profile fields.',
        variant: 'destructive',
      });
      return;
    }

    try {
      setSavingSections((prev) => ({ ...prev, personal: true }));
      const response = (await apiRequest('/api/profile/me', {
        method: 'PUT',
        token,
        body: {
          seller_full_name: formData.seller_full_name.trim(),
          seller_profile_image: formData.seller_profile_image,
          seller_date_of_birth: dobTrimmed,
          seller_gender: formData.seller_gender.trim(),
          seller_nationality: nationalityTrimmed,
          seller_short_bio: formData.seller_short_bio.trim(),
        },
      })) as { profile?: Record<string, any> };

      if (response?.profile) {
        setCurrentUserData({ ...(currentUser || {}), ...response.profile });
        applyLoadedProfile(response.profile);
      } else {
        setInitialFormData(formData);
      }
      toast({
        title: 'Saved',
        description: 'Personal details and bio updated successfully.',
      });
    } catch (error) {
      toast({
        title: 'Save failed',
        description: (error as Error).message,
        variant: 'destructive',
      });
    } finally {
      setSavingSections((prev) => ({ ...prev, personal: false }));
    }
  };

  const handleSaveContacts = async () => {
    if (!token) return;

    const errors: Record<string, string> = {
      ...validateSocialLinks(formData.personal_social_links, 'personalSocialLink'),
    };
    const trimmedAltPhone = formData.seller_alternate_contact_number.trim();
    if (trimmedAltPhone && !isValidPhoneNumber(trimmedAltPhone)) {
      errors.seller_alternate_contact_number =
        'Please enter a valid alternate contact number (at least 10 digits).';
    }

    if (Object.keys(errors).length > 0) {
      setValidationErrors((prev) => ({ ...prev, ...errors }));
      toast({
        title: 'Validation failed',
        description: 'Please fix the contact details errors before saving.',
        variant: 'destructive',
      });
      return;
    }

    try {
      setSavingSections((prev) => ({ ...prev, contacts: true }));
      const sanitizedLinks = sanitizeSocialLinksPayload(formData.personal_social_links);

      const response = (await apiRequest('/api/profile/me', {
        method: 'PUT',
        token,
        body: {
          seller_alternate_contact_number: trimmedAltPhone,
          personal_social_links: sanitizedLinks,
        },
      })) as { profile?: Record<string, any> };

      if (response?.profile) {
        setCurrentUserData({ ...(currentUser || {}), ...response.profile });
        applyLoadedProfile(response.profile);
      } else {
        setInitialFormData(formData);
      }
      toast({
        title: 'Saved',
        description: 'Personal contact details and social links updated successfully.',
      });
    } catch (error) {
      toast({
        title: 'Save failed',
        description: (error as Error).message,
        variant: 'destructive',
      });
    } finally {
      setSavingSections((prev) => ({ ...prev, contacts: false }));
    }
  };

  const handleSaveAddress = async () => {
    if (!token) return;
    try {
      setSavingSections((prev) => ({ ...prev, address: true }));
      const response = (await apiRequest('/api/profile/me', {
        method: 'PUT',
        token,
        body: {
          seller_personal_address: {
            address_country: formData.addressCountry.trim(),
            address_state: formData.addressState.trim(),
            address_city: formData.addressCity.trim(),
            address_pin_code: formData.address_pin_code.trim(),
            address_line_1: formData.address_line_1.trim(),
            latitude: formData.addressLatitude ? Number(formData.addressLatitude) : undefined,
            longitude: formData.addressLongitude ? Number(formData.addressLongitude) : undefined,
            altitude: formData.addressAltitude ? Number(formData.addressAltitude) : undefined,
          },
        },
      })) as { profile?: Record<string, any> };

      if (response?.profile) {
        setCurrentUserData({ ...(currentUser || {}), ...response.profile });
        applyLoadedProfile(response.profile);
      } else {
        setInitialFormData(formData);
      }
      toast({ title: 'Saved', description: 'Personal address updated successfully.' });
    } catch (error) {
      toast({
        title: 'Save failed',
        description: (error as Error).message,
        variant: 'destructive',
      });
    } finally {
      setSavingSections((prev) => ({ ...prev, address: false }));
    }
  };

  const handleRequestEmailOtp = async (emailToVerify?: string | React.MouseEvent) => {
    const targetEmail =
      typeof emailToVerify === 'string' ? emailToVerify : newEmailVal.trim();
    if (!targetEmail || !isValidEmailAddress(targetEmail)) {
      setEmailUpdateOtpError('Please enter a valid email address');
      return;
    }

    try {
      setEmailUpdateSubmitting(true);
      setEmailUpdateOtpError('');
      await apiRequest('/api/auth/request-contact-change-otp', {
        method: 'POST',
        token,
        body: { type: 'email', newValue: targetEmail },
      });
      setEmailOtpSent(true);
      setEmailUpdateCountdown(60);
      setEmailUpdateCanResend(false);
      setEmailUpdateOtp('');
      toast({
        title: 'OTP Sent',
        description: `A verification code has been sent to ${targetEmail}`,
      });
    } catch (error) {
      setEmailUpdateOtpError(error instanceof Error ? error.message : 'Failed to send OTP');
    } finally {
      setEmailUpdateSubmitting(false);
    }
  };

  const handleVerifyEmailUpdate = async () => {
    if (emailUpdateOtp.length !== 6) {
      setEmailUpdateOtpError('Please enter a 6-digit OTP');
      return;
    }

    try {
      setEmailUpdateSubmitting(true);
      setEmailUpdateOtpError('');
      const updatedEmail = newEmailVal.trim();
      const response = (await apiRequest('/api/auth/verify-contact-change-otp', {
        method: 'POST',
        token,
        body: { type: 'email', newValue: updatedEmail, otp: emailUpdateOtp },
      })) as { seller?: Record<string, any> };

      if (response?.seller) {
        setCurrentUserData({ ...(currentUser || {}), ...response.seller });
      }

      setFormData((prev) => ({ ...prev, seller_email: updatedEmail }));
      setInitialFormData((prev) => ({ ...prev, seller_email: updatedEmail }));
      setEmailVerified(true);
      setEmailUpdateModalOpen(false);
      setNewEmailVal('');
      setEmailOtpSent(false);
      setEmailUpdateOtp('');
      toast({
        title: 'Email Updated',
        description: 'Your personal email address has been updated successfully.',
      });
    } catch (error) {
      setEmailUpdateOtpError(error instanceof Error ? error.message : 'Verification failed');
    } finally {
      setEmailUpdateSubmitting(false);
    }
  };

  const handleRequestPhoneOtp = async (phoneToVerify?: string | React.MouseEvent) => {
    const targetPhone =
      typeof phoneToVerify === 'string' ? phoneToVerify : newPhoneVal.trim();
    if (!targetPhone || !isValidPhoneNumber(targetPhone)) {
      setPhoneUpdateOtpError('Please enter a valid phone number (at least 10 digits)');
      return;
    }

    try {
      setPhoneUpdateSubmitting(true);
      setPhoneUpdateOtpError('');
      await apiRequest('/api/auth/request-contact-change-otp', {
        method: 'POST',
        token,
        body: { type: 'phone', newValue: targetPhone },
      });
      setPhoneOtpSent(true);
      setPhoneUpdateCountdown(60);
      setPhoneUpdateCanResend(false);
      setPhoneUpdateOtp('');
      toast({
        title: 'OTP Sent',
        description: `A verification code has been sent to ${targetPhone}`,
      });
    } catch (error) {
      setPhoneUpdateOtpError(error instanceof Error ? error.message : 'Failed to send OTP');
    } finally {
      setPhoneUpdateSubmitting(false);
    }
  };

  const handleVerifyPhoneUpdate = async () => {
    if (phoneUpdateOtp.length !== 6) {
      setPhoneUpdateOtpError('Please enter a 6-digit OTP');
      return;
    }

    try {
      setPhoneUpdateSubmitting(true);
      setPhoneUpdateOtpError('');
      const updatedPhone = newPhoneVal.trim();
      const response = (await apiRequest('/api/auth/verify-contact-change-otp', {
        method: 'POST',
        token,
        body: { type: 'phone', newValue: updatedPhone, otp: phoneUpdateOtp },
      })) as { seller?: Record<string, any> };

      if (response?.seller) {
        setCurrentUserData({ ...(currentUser || {}), ...response.seller });
      }

      setFormData((prev) => ({ ...prev, seller_phone_number: updatedPhone }));
      setInitialFormData((prev) => ({ ...prev, seller_phone_number: updatedPhone }));
      setPhoneVerified(true);
      setPhoneUpdateModalOpen(false);
      setNewPhoneVal('');
      setPhoneOtpSent(false);
      setPhoneUpdateOtp('');
      toast({
        title: 'Phone Updated',
        description: 'Your personal phone number has been updated successfully.',
      });
    } catch (error) {
      setPhoneUpdateOtpError(error instanceof Error ? error.message : 'Verification failed');
    } finally {
      setPhoneUpdateSubmitting(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>Profile Information - OpenedTrade Seller Hub</title>
      </Helmet>

      <div className="mx-auto w-full max-w-7xl space-y-6 pb-8">
        <PageHeader
          title="Profile Information"
          subtitle="Manage your personal seller identity, bio, personal contact channels, and residential address."
          variant="simple"
          onRefresh={() => void loadProfile(true)}
          isRefreshing={loading}
        />

        {/* Personal Information (Registration Details + Personal Bio) */}
        <div className="space-y-5 rounded-3xl border border-slate-200/80 bg-white/95 p-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                <User className="h-5 w-5 text-amber-500" aria-hidden="true" />
                Personal Information
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Your personal seller details from registration and personal bio (separate from your shop/space profile).
              </p>
            </div>
            {formData.seller_id && (
              <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 font-mono text-xs font-semibold text-slate-600">
                Seller ID: {formData.seller_id}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <FormInput
                label="Full Name"
                value={formData.seller_full_name}
                onChange={setField('seller_full_name')}
                disabled={savingSections.personal || loading}
                placeholder="Your personal full name"
              />
              {validationErrors.seller_full_name && (
                <p className="mt-1 flex items-center gap-1 text-xs text-rose-600" role="alert">
                  <AlertCircle className="h-3 w-3" aria-hidden="true" />
                  {validationErrors.seller_full_name}
                </p>
              )}
            </div>

            <FormInput
              label="Registered Email ID"
              value={formData.seller_email}
              disabled
              placeholder="Not configured"
            />

            <FormInput
              label="Registered Phone No."
              value={formData.seller_phone_number}
              disabled
              placeholder="Not configured"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <CalendarSelect
              mode="date"
              label="Date of Birth"
              minDate="1900-01-01"
              maxDate={new Date().toISOString().split('T')[0]}
              value={formData.seller_date_of_birth}
              onChange={(nextDate) => {
                setFormData((prev) => ({ ...prev, seller_date_of_birth: nextDate }));
                setValidationErrors((prev) => {
                  if (!prev.seller_date_of_birth) return prev;
                  const next = { ...prev };
                  delete next.seller_date_of_birth;
                  return next;
                });
              }}
              error={validationErrors.seller_date_of_birth}
              disabled={savingSections.personal || loading}
            />

            <FormSelect
              label="Gender"
              value={formData.seller_gender}
              onChange={setField('seller_gender')}
              disabled={savingSections.personal || loading}
              options={GENDER_OPTIONS}
            />

            <div>
              <FormSelect
                label="Nationality"
                value={formData.seller_nationality}
                onChange={setField('seller_nationality')}
                disabled={savingSections.personal || loading}
                options={NATIONALITY_OPTIONS}
              />
              {validationErrors.seller_nationality && (
                <p className="mt-1 flex items-center gap-1 text-xs text-rose-600" role="alert">
                  <AlertCircle className="h-3 w-3" aria-hidden="true" />
                  {validationErrors.seller_nationality}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <FileUploadField
                label="Profile Photo"
                accept="image/*"
                disabled={savingSections.personal || loading}
                uploadFolder="openedtrade/sellers"
                value={formData.seller_profile_image}
                previewUrl={formData.seller_profile_image || undefined}
                buttonLabel="Upload Photo"
                removeLabel="Remove Photo"
                onChange={(value) => {
                  const photoUrl =
                    typeof value === 'string' ? value : Array.isArray(value) ? value[0] || null : null;
                  setFormData((prev) => ({ ...prev, seller_profile_image: photoUrl }));
                }}
                onRemove={() =>
                  setFormData((prev) => ({ ...prev, seller_profile_image: null }))
                }
                onError={(error) =>
                  toast({ title: 'Upload error', description: error, variant: 'destructive' })
                }
              />
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="seller-personal-bio"
                className="mb-2 block text-sm font-semibold text-slate-800"
              >
                Personal Bio ({formData.seller_short_bio.length}/{MAX_BIO_LENGTH})
              </label>
              <textarea
                id="seller-personal-bio"
                value={formData.seller_short_bio}
                onChange={(e) => {
                  const value = e.target.value.slice(0, MAX_BIO_LENGTH);
                  setFormData((prev) => ({ ...prev, seller_short_bio: value }));
                }}
                disabled={savingSections.personal || loading}
                rows={4}
                maxLength={MAX_BIO_LENGTH}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 transition focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-400/30 disabled:bg-slate-50"
                placeholder="Share a brief bio about yourself as a seller..."
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              onClick={handleSavePersonal}
              disabled={savingSections.personal || loading}
              className="rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-5 font-bold text-slate-950 shadow-sm hover:brightness-105"
            >
              {savingSections.personal ? 'Saving...' : 'Save Personal Information'}
            </Button>
            {hasUnsavedChanges && (
              <Button
                type="button"
                onClick={resetFormData}
                variant="outline"
                disabled={savingSections.personal}
                className="rounded-xl"
              >
                Reset Changes
              </Button>
            )}
          </div>
        </div>

        {/* Personal Contacts */}
        <div className="space-y-6 rounded-3xl border border-slate-200/80 bg-white/95 p-6 shadow-sm">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <Phone className="h-5 w-5 text-amber-500" aria-hidden="true" />
              Contacts
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Personal email address, phone number, alternate contact number, and personal social media links.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Personal Email Card */}
            <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Email Address
                  </span>
                  <VerificationBadge verified={emailVerified} />
                </div>
                <div className="break-all text-base font-semibold text-slate-900">
                  {formData.seller_email || 'Not configured'}
                </div>
              </div>
              <div className="mt-4 flex items-center justify-end gap-2">
                {!emailVerified && formData.seller_email && (
                  <Button
                    type="button"
                    onClick={() => {
                      setNewEmailVal(formData.seller_email);
                      setEmailOtpSent(false);
                      setEmailUpdateOtp('');
                      setEmailUpdateOtpError('');
                      setEmailUpdateModalOpen(true);
                      void handleRequestEmailOtp(formData.seller_email);
                    }}
                    size="sm"
                    className="rounded-xl bg-amber-500 font-semibold text-slate-950 hover:bg-amber-600"
                  >
                    Verify Email
                  </Button>
                )}
                <Button
                  type="button"
                  onClick={() => {
                    setNewEmailVal(formData.seller_email);
                    setEmailOtpSent(false);
                    setEmailUpdateOtp('');
                    setEmailUpdateOtpError('');
                    setEmailUpdateModalOpen(true);
                  }}
                  variant="outline"
                  size="sm"
                  className="rounded-xl"
                >
                  Update Email
                </Button>
              </div>
            </div>

            {/* Personal Phone Card */}
            <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Phone No.
                  </span>
                  <VerificationBadge verified={phoneVerified} />
                </div>
                <div className="text-base font-semibold text-slate-900">
                  {formData.seller_phone_number || 'Not configured'}
                </div>
              </div>
              <div className="mt-4 flex items-center justify-end gap-2">
                {!phoneVerified && formData.seller_phone_number && (
                  <Button
                    type="button"
                    onClick={() => {
                      setNewPhoneVal(formData.seller_phone_number);
                      setPhoneOtpSent(false);
                      setPhoneUpdateOtp('');
                      setPhoneUpdateOtpError('');
                      setPhoneUpdateModalOpen(true);
                      void handleRequestPhoneOtp(formData.seller_phone_number);
                    }}
                    size="sm"
                    className="rounded-xl bg-amber-500 font-semibold text-slate-950 hover:bg-amber-600"
                  >
                    Verify Phone
                  </Button>
                )}
                <Button
                  type="button"
                  onClick={() => {
                    setNewPhoneVal(formData.seller_phone_number);
                    setPhoneOtpSent(false);
                    setPhoneUpdateOtp('');
                    setPhoneUpdateOtpError('');
                    setPhoneUpdateModalOpen(true);
                  }}
                  variant="outline"
                  size="sm"
                  className="rounded-xl"
                >
                  Update Phone
                </Button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <FormInput
                label="Alternate Contact No."
                type="tel"
                value={formData.seller_alternate_contact_number}
                onChange={setField('seller_alternate_contact_number')}
                disabled={savingSections.contacts || loading}
                placeholder="+91 98765 43210"
              />
              {validationErrors.seller_alternate_contact_number && (
                <p className="mt-1 flex items-center gap-1 text-xs text-rose-600" role="alert">
                  <AlertCircle className="h-3 w-3" aria-hidden="true" />
                  {validationErrors.seller_alternate_contact_number}
                </p>
              )}
            </div>
          </div>

          <SocialLinksEditor
            label="Personal Social Media Links"
            helperText="Your personal profiles (distinct from your shop/business social channels)."
            links={formData.personal_social_links}
            maxLinks={MAX_PERSONAL_SOCIAL_LINKS}
            disabled={savingSections.contacts || loading}
            errors={validationErrors}
            errorPrefix="personalSocialLink"
            onChange={(nextLinks) => {
              setFormData((prev) => ({ ...prev, personal_social_links: nextLinks }));
              setValidationErrors((prev) => {
                const updated = { ...prev };
                Object.keys(updated).forEach((key) => {
                  if (key.startsWith('personalSocialLink_')) delete updated[key];
                });
                return updated;
              });
            }}
          />

          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              onClick={handleSaveContacts}
              disabled={savingSections.contacts || loading}
              className="rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-5 font-bold text-slate-950 shadow-sm hover:brightness-105"
            >
              {savingSections.contacts ? 'Saving...' : 'Save Contacts'}
            </Button>
          </div>
        </div>

        {/* Address Information */}
        <div className="space-y-4 rounded-3xl border border-slate-200/80 bg-white/95 p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                <MapPin className="h-5 w-5 text-amber-500" aria-hidden="true" />
                Address Information
              </h2>
              <p className="text-sm text-slate-500">
                Personal residential address used for identity verification.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleUseCurrentLocation}
              disabled={locatingAddress || savingSections.address || loading}
              className="gap-2 rounded-xl"
            >
              <MapPin className="h-4 w-4 text-amber-500" aria-hidden="true" />
              {locatingAddress ? 'Detecting...' : 'Use Current Location'}
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FormInput
              label="Country"
              value={formData.addressCountry}
              onChange={setField('addressCountry')}
              disabled={savingSections.address || loading}
            />
            <FormInput
              label="State / Region"
              value={formData.addressState}
              onChange={setField('addressState')}
              disabled={savingSections.address || loading}
            />
            <FormInput
              label="City"
              value={formData.addressCity}
              onChange={setField('addressCity')}
              disabled={savingSections.address || loading}
            />
            <FormInput
              label="Postal Code"
              value={formData.address_pin_code}
              onChange={setField('address_pin_code')}
              disabled={savingSections.address || loading}
            />
            <div className="md:col-span-2">
              <FormInput
                label="Full Address"
                value={formData.address_line_1}
                onChange={setField('address_line_1')}
                disabled={savingSections.address || loading}
              />
            </div>
            <FormInput
              label="Latitude"
              type="number"
              value={formData.addressLatitude}
              onChange={setField('addressLatitude')}
              disabled={savingSections.address || loading}
            />
            <FormInput
              label="Longitude"
              type="number"
              value={formData.addressLongitude}
              onChange={setField('addressLongitude')}
              disabled={savingSections.address || loading}
            />
            <FormInput
              label="Altitude (meters)"
              type="number"
              value={formData.addressAltitude}
              onChange={setField('addressAltitude')}
              disabled={savingSections.address || loading}
            />
          </div>

          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              onClick={handleSaveAddress}
              disabled={savingSections.address || loading}
              className="rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-5 font-bold text-slate-950 shadow-sm hover:brightness-105"
            >
              {savingSections.address ? 'Saving...' : 'Save Address'}
            </Button>
            {hasUnsavedChanges && (
              <Button
                type="button"
                onClick={resetFormData}
                variant="outline"
                disabled={savingSections.address}
                className="rounded-xl"
              >
                Reset Changes
              </Button>
            )}
          </div>
        </div>

        {/* Email OTP Modal */}
        <BaseModal
          isOpen={emailUpdateModalOpen}
          onClose={() => !emailUpdateSubmitting && setEmailUpdateModalOpen(false)}
          closeDisabled={emailUpdateSubmitting}
          title={emailOtpSent ? 'Verify OTP' : 'Update Email Address'}
          description={
            !emailOtpSent
              ? 'Enter your new personal email address. We will send a 6-digit OTP code to verify it.'
              : 'Please enter the 6-digit OTP verification code.'
          }
          icon={Mail}
          iconColorClass="bg-amber-50 text-amber-600"
        >
          {!emailOtpSent ? (
            <div className="space-y-4">
              <div>
                <FormInput
                  label="New Email Address"
                  type="email"
                  placeholder="e.g., name@example.com"
                  value={newEmailVal}
                  onChange={(e) => setNewEmailVal(e.target.value)}
                  disabled={emailUpdateSubmitting}
                />
                {emailUpdateOtpError && (
                  <p className="mt-1.5 flex items-center gap-1 text-xs text-rose-600">
                    <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    {emailUpdateOtpError}
                  </p>
                )}
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEmailUpdateModalOpen(false)}
                  disabled={emailUpdateSubmitting}
                  className="rounded-xl"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={handleRequestEmailOtp}
                  disabled={emailUpdateSubmitting || !newEmailVal.trim()}
                  className="rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 font-bold text-slate-950"
                >
                  {emailUpdateSubmitting ? 'Sending OTP...' : 'Send OTP'}
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-col gap-1 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-sm text-amber-900">
                <span className="font-semibold">OTP Code Sent</span>
                <span className="break-all text-xs text-amber-800">
                  Sent to: {newEmailVal.trim()}
                </span>
              </div>

              <div className="flex justify-center py-2">
                <OTPInput value={emailUpdateOtp} onChange={setEmailUpdateOtp} length={6} />
              </div>

              {emailUpdateOtpError && (
                <p className="flex items-center justify-center gap-1 text-xs text-rose-600">
                  <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  {emailUpdateOtpError}
                </p>
              )}

              <div className="space-y-3 pt-2">
                <Button
                  type="button"
                  onClick={handleVerifyEmailUpdate}
                  disabled={emailUpdateSubmitting || emailUpdateOtp.length !== 6}
                  className="w-full rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 font-bold text-slate-950"
                >
                  {emailUpdateSubmitting ? 'Verifying...' : 'Verify & Update Email'}
                </Button>

                <div className="flex items-center justify-between px-1 text-xs text-slate-500">
                  <button
                    type="button"
                    onClick={() => setEmailOtpSent(false)}
                    disabled={emailUpdateSubmitting}
                    className="font-semibold text-amber-600 hover:underline disabled:opacity-50"
                  >
                    Change Email Address
                  </button>

                  <button
                    type="button"
                    onClick={handleRequestEmailOtp}
                    disabled={!emailUpdateCanResend || emailUpdateSubmitting}
                    className="font-medium text-slate-700 hover:underline disabled:text-slate-400 disabled:no-underline"
                  >
                    {emailUpdateCanResend ? 'Resend OTP' : `Resend in ${emailUpdateCountdown}s`}
                  </button>
                </div>
              </div>
            </div>
          )}
        </BaseModal>

        {/* Phone OTP Modal */}
        <BaseModal
          isOpen={phoneUpdateModalOpen}
          onClose={() => !phoneUpdateSubmitting && setPhoneUpdateModalOpen(false)}
          closeDisabled={phoneUpdateSubmitting}
          title={phoneOtpSent ? 'Verify OTP' : 'Update Phone Number'}
          description={
            !phoneOtpSent
              ? 'Enter your new personal phone number. We will send a 6-digit OTP code to verify it.'
              : 'Please enter the 6-digit OTP verification code.'
          }
          icon={Phone}
          iconColorClass="bg-amber-50 text-amber-600"
        >
          {!phoneOtpSent ? (
            <div className="space-y-4">
              <div>
                <FormInput
                  label="New Phone Number"
                  type="tel"
                  placeholder="e.g., +91 98765 43210"
                  value={newPhoneVal}
                  onChange={(e) => setNewPhoneVal(e.target.value)}
                  disabled={phoneUpdateSubmitting}
                />
                {phoneUpdateOtpError && (
                  <p className="mt-1.5 flex items-center gap-1 text-xs text-rose-600">
                    <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    {phoneUpdateOtpError}
                  </p>
                )}
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setPhoneUpdateModalOpen(false)}
                  disabled={phoneUpdateSubmitting}
                  className="rounded-xl"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={handleRequestPhoneOtp}
                  disabled={phoneUpdateSubmitting || !newPhoneVal.trim()}
                  className="rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 font-bold text-slate-950"
                >
                  {phoneUpdateSubmitting ? 'Sending OTP...' : 'Send OTP'}
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-col gap-1 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-sm text-amber-900">
                <span className="font-semibold">OTP Code Sent</span>
                <span className="break-all text-xs text-amber-800">
                  Sent to: {newPhoneVal.trim()}
                </span>
              </div>

              <div className="flex justify-center py-2">
                <OTPInput value={phoneUpdateOtp} onChange={setPhoneUpdateOtp} length={6} />
              </div>

              {phoneUpdateOtpError && (
                <p className="flex items-center justify-center gap-1 text-xs text-rose-600">
                  <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  {phoneUpdateOtpError}
                </p>
              )}

              <div className="space-y-3 pt-2">
                <Button
                  type="button"
                  onClick={handleVerifyPhoneUpdate}
                  disabled={phoneUpdateSubmitting || phoneUpdateOtp.length !== 6}
                  className="w-full rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 font-bold text-slate-950"
                >
                  {phoneUpdateSubmitting ? 'Verifying...' : 'Verify & Update Phone'}
                </Button>

                <div className="flex items-center justify-between px-1 text-xs text-slate-500">
                  <button
                    type="button"
                    onClick={() => setPhoneOtpSent(false)}
                    disabled={phoneUpdateSubmitting}
                    className="font-semibold text-amber-600 hover:underline disabled:opacity-50"
                  >
                    Change Phone Number
                  </button>

                  <button
                    type="button"
                    onClick={handleRequestPhoneOtp}
                    disabled={!phoneUpdateCanResend || phoneUpdateSubmitting}
                    className="font-medium text-slate-700 hover:underline disabled:text-slate-400 disabled:no-underline"
                  >
                    {phoneUpdateCanResend ? 'Resend OTP' : `Resend in ${phoneUpdateCountdown}s`}
                  </button>
                </div>
              </div>
            </div>
          )}
        </BaseModal>
      </div>
    </>
  );
};

export default Profileinfo;
