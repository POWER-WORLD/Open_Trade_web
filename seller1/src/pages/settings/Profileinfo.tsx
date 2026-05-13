import React, { useCallback, useEffect, useState } from 'react';
import { Helmet } from 'react-helmet';
import { FormInput } from '@/components/ui/form-input';
import { FormSelect } from '@/components/ui/form-select';
import { Button } from '@/components/ui/button';
import { OTPInput } from '@/components/ui/otp-input';
import { FileUploadField } from '@/components/ui/file-upload-field';
import { useAuth } from '@/contexts/AuthContext';
import { apiRequest } from '@/services/apiClient';
import { useToast } from '@/components/ui/use-toast';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { Plus, Trash2, MapPin, X, AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react';

const MAX_PERSONAL_SOCIAL_MEDIA_LINKS = 5;
const MAX_BIO_LENGTH = 500;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+]?[(]?[0-9]{3}[)]?[-\s.]?[0-9]{3}[-\s.]?[0-9]{4,6}$/;

const isValidEmail = (email: string) => EMAIL_REGEX.test(email);
const isValidPhone = (phone: string) => phone.length >= 10 && PHONE_REGEX.test(phone.replace(/\s/g, ''));
const isValidUrl = (url: string) => {
  try {
    new URL(url.startsWith('http') ? url : `https://${url}`);
    return true;
  } catch {
    return false;
  }
};

interface SocialMediaLink {
  name: string;
  url: string;
}

const inferSocialMediaNameFromUrl = (url: unknown): string => {
  const value = typeof url === 'string' ? url.trim() : '';
  if (!value) return '';

  try {
    const normalized = value.startsWith('http://') || value.startsWith('https://') ? value : `https://${value}`;
    const hostname = new URL(normalized).hostname.replace(/^www\./i, '');
    const firstSegment = hostname.split('.').filter(Boolean)[0] || '';
    return firstSegment ? firstSegment.charAt(0).toUpperCase() + firstSegment.slice(1) : '';
  } catch {
    return '';
  }
};

const normalizePersonalSocialMediaLinks = (links: unknown): SocialMediaLink[] => {
  if (!Array.isArray(links)) return [];

  return (links as unknown[])
    .slice(0, MAX_PERSONAL_SOCIAL_MEDIA_LINKS)
    .map((entry) => {
      if (typeof entry === 'string') {
        const url = (entry as string).trim();
        return { name: inferSocialMediaNameFromUrl(url), url };
      }

      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return null;

      const e = entry as Record<string, unknown>;
      const url = typeof e.url === 'string' ? (e.url as string).trim() : '';
      const nameCandidate =
        typeof e.name === 'string'
          ? (e.name as string).trim()
          : typeof e.platform === 'string'
            ? (e.platform as string).trim()
            : '';

      return { name: nameCandidate || inferSocialMediaNameFromUrl(url), url };
    })
    .filter((entry): entry is SocialMediaLink => entry !== null && !!(entry.name || entry.url));
};

interface ProfileFormData {
  fullName: string;
  userId: string;
  profilePhoto: string | File | null;
  emailAddress: string;
  phoneNumber: string;
  dateOfBirth: string;
  gender: string;
  nationality: string;
  alternateContactNumber: string;
  addressCountry: string;
  addressState: string;
  addressCity: string;
  addressPostalCode: string;
  addressFullLine: string;
  addressLatitude: string;
  addressLongitude: string;
  addressAltitude: string;
  shortBio: string;
  personalSocialMediaLinks: SocialMediaLink[];
}

const Profileinfo: React.FC = () => {
  const { token, setCurrentUserData } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [savingSections, setSavingSections] = useState({ personal: false, address: false, optional: false });
  const [locatingAddress, setLocatingAddress] = useState(false);
  const [formData, setFormData] = useState<ProfileFormData>({
    fullName: '',
    userId: '',
    profilePhoto: null,
    emailAddress: '',
    phoneNumber: '',
    dateOfBirth: '',
    gender: '',
    nationality: '',
    alternateContactNumber: '',
    addressCountry: '',
    addressState: '',
    addressCity: '',
    addressPostalCode: '',
    addressFullLine: '',
    addressLatitude: '',
    addressLongitude: '',
    addressAltitude: '',
    shortBio: '',
    personalSocialMediaLinks: [{ name: '', url: '' }]
  });
  const [initialFormData, setInitialFormData] = useState<ProfileFormData>(formData);
  const [profilePhotoPreview, setProfilePhotoPreview] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  // Email OTP verification
  const [originalEmail, setOriginalEmail] = useState('');
  const [emailVerified, setEmailVerified] = useState(true);
  const [emailOtpModalOpen, setEmailOtpModalOpen] = useState(false);
  const [emailOtpValue, setEmailOtpValue] = useState('');
  const [emailOtpError, setEmailOtpError] = useState('');
  const [emailOtpSubmitting, setEmailOtpSubmitting] = useState(false);
  const [emailOtpCountdown, setEmailOtpCountdown] = useState(0);
  const [emailOtpCanResend, setEmailOtpCanResend] = useState(false);

  // Phone OTP verification
  const [originalPhone, setOriginalPhone] = useState('');
  const [phoneVerified, setPhoneVerified] = useState(true);
  const [phoneOtpModalOpen, setPhoneOtpModalOpen] = useState(false);
  const [phoneOtpValue, setPhoneOtpValue] = useState('');
  const [phoneOtpError, setPhoneOtpError] = useState('');
  const [phoneOtpSubmitting, setPhoneOtpSubmitting] = useState(false);
  const [phoneOtpCountdown, setPhoneOtpCountdown] = useState(0);
  const [phoneOtpCanResend, setPhoneOtpCanResend] = useState(false);

  const setField = (field: keyof ProfileFormData) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const value = (event.target as HTMLInputElement).type === 'checkbox' ? (event.target as HTMLInputElement).checked : event.target.value;
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (validationErrors[field]) {
      setValidationErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  // Email OTP countdown effect
  useEffect(() => {
    if (emailOtpCountdown <= 0) {
      setEmailOtpCanResend(true);
      return;
    }
    const timer = setInterval(() => {
      setEmailOtpCountdown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [emailOtpCountdown]);

  // Phone OTP countdown effect
  useEffect(() => {
    if (phoneOtpCountdown <= 0) {
      setPhoneOtpCanResend(true);
      return;
    }
    const timer = setInterval(() => {
      setPhoneOtpCountdown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [phoneOtpCountdown]);

  // Warn user about unsaved changes
  useEffect(() => {
    const hasUnsavedChanges = JSON.stringify(formData) !== JSON.stringify(initialFormData);
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [formData, initialFormData]);

  const hasUnsavedChanges = JSON.stringify(formData) !== JSON.stringify(initialFormData);

  const getCurrentPosition = async (): Promise<any> => {
    if (!navigator.geolocation) throw new Error('Geolocation is not supported.');
    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 10000 });
    });
  };

  const reverseGeocode = async (latitude: number, longitude: number) => {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`,
      { headers: { Accept: 'application/json' } }
    );
    if (!response.ok) throw new Error('Geocoding failed');
    const payload = await response.json();
    return {
      country: payload?.address?.country || '',
      state: payload?.address?.state || '',
      city: payload?.address?.city || payload?.address?.town || '',
      postalCode: payload?.address?.postcode || '',
      displayName: payload?.display_name || ''
    };
  };

  const handleUseCurrentLocation = async () => {
    setLocatingAddress(true);
    try {
      const position = await getCurrentPosition();
      const { latitude, longitude } = position.coords;
      const geocoded = await reverseGeocode(latitude, longitude);

      setFormData((prev) => ({
        ...prev,
        addressCountry: geocoded.country,
        addressState: geocoded.state,
        addressCity: geocoded.city,
        addressPostalCode: geocoded.postalCode,
        addressFullLine: geocoded.displayName,
        addressLatitude: String(latitude),
        addressLongitude: String(longitude)
      }));

      toast({ title: 'Location detected', description: 'Address updated from your current location' });
    } catch (error) {
      toast({ title: 'Location failed', description: (error as Error).message, variant: 'destructive' });
    } finally {
      setLocatingAddress(false);
    }
  };

  const loadProfile = useCallback(async () => {
    if (!token) return;
    try {
      setLoading(true);
      const response = await apiRequest('/api/profile/me', { method: 'GET', token });
      const profile = response?.profile || {};

      const newFormData: ProfileFormData = {
        fullName: profile.fullName || '',
        userId: profile.userId || '',
        profilePhoto: profile.profilePhoto || null,
        emailAddress: profile.emailAddress || '',
        phoneNumber: profile.phoneNumber || '',
        dateOfBirth: profile.dateOfBirth || '',
        gender: profile.gender || '',
        nationality: profile.nationality || '',
        alternateContactNumber: profile.alternateContactNumber || '',
        addressCountry: profile.address?.country || '',
        addressState: profile.address?.state || '',
        addressCity: profile.address?.city || '',
        addressPostalCode: profile.address?.postalCode || '',
        addressFullLine: profile.address?.fullLine || '',
        addressLatitude: profile.address?.latitude ? String(profile.address.latitude) : '',
        addressLongitude: profile.address?.longitude ? String(profile.address.longitude) : '',
        addressAltitude: profile.address?.altitude ? String(profile.address.altitude) : '',
        shortBio: profile.shortBio || '',
        personalSocialMediaLinks: normalizePersonalSocialMediaLinks(profile.personalSocialMediaLinks)
      };

      setFormData(newFormData);
      setInitialFormData(newFormData);
      if (profile.profilePhoto) {
        setProfilePhotoPreview(profile.profilePhoto);
      }

      setOriginalEmail(profile.emailAddress || '');
      setOriginalPhone(profile.phoneNumber || '');
      setEmailVerified(profile.emailVerified !== false);
      setPhoneVerified(profile.phoneVerified !== false);
    } catch (error) {
      toast({ title: 'Load failed', description: (error as Error).message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [token, toast]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleSavePersonal = async () => {
    if (!token) return;
    
    // Validation
    const errors: Record<string, string> = {};
    if (!formData.fullName.trim()) errors.fullName = 'Full name is required';
    if (formData.emailAddress && !isValidEmail(formData.emailAddress)) errors.emailAddress = 'Invalid email address';
    if (formData.phoneNumber && !isValidPhone(formData.phoneNumber)) errors.phoneNumber = 'Invalid phone number';
    
    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      toast({ title: 'Validation failed', description: 'Please correct the errors', variant: 'destructive' });
      return;
    }

    try {
      setSavingSections((prev) => ({ ...prev, personal: true }));
      
      // Check if email changed and needs verification
      if (formData.emailAddress !== originalEmail && !emailVerified) {
        setEmailOtpModalOpen(true);
        setEmailOtpCountdown(60);
        setEmailOtpCanResend(false);
        return;
      }

      // Check if phone changed and needs verification
      if (formData.phoneNumber !== originalPhone && !phoneVerified) {
        setPhoneOtpModalOpen(true);
        setPhoneOtpCountdown(60);
        setPhoneOtpCanResend(false);
        return;
      }

      await apiRequest('/api/profile/me', {
        method: 'PUT',
        token,
        body: {
          fullName: formData.fullName,
          emailAddress: formData.emailAddress,
          phoneNumber: formData.phoneNumber,
          dateOfBirth: formData.dateOfBirth,
          gender: formData.gender,
          nationality: formData.nationality,
          alternateContactNumber: formData.alternateContactNumber,
          profilePhoto: formData.profilePhoto
        }
      });
      
      setInitialFormData(formData);
      toast({ title: 'Saved', description: 'Personal details updated successfully.', variant: 'default' });
    } catch (error) {
      toast({ title: 'Save failed', description: (error as Error).message, variant: 'destructive' });
    } finally {
      setSavingSections((prev) => ({ ...prev, personal: false }));
    }
  };

  const handleSaveAddress = async () => {
    if (!token) return;
    try {
      setSavingSections((prev) => ({ ...prev, address: true }));
      await apiRequest('/api/profile/me', {
        method: 'PUT',
        token,
        body: {
          address: {
            country: formData.addressCountry,
            state: formData.addressState,
            city: formData.addressCity,
            postalCode: formData.addressPostalCode,
            fullLine: formData.addressFullLine,
            latitude: formData.addressLatitude ? Number(formData.addressLatitude) : null,
            longitude: formData.addressLongitude ? Number(formData.addressLongitude) : null,
            altitude: formData.addressAltitude ? Number(formData.addressAltitude) : null
          }
        }
      });
      setInitialFormData(formData);
      toast({ title: 'Saved', description: 'Address details updated successfully.' });
    } catch (error) {
      toast({ title: 'Save failed', description: (error as Error).message, variant: 'destructive' });
    } finally {
      setSavingSections((prev) => ({ ...prev, address: false }));
    }
  };

  const handleSaveOptional = async () => {
    if (!token) return;
    
    // Validate social media links
    const errors: Record<string, string> = {};
    formData.personalSocialMediaLinks.forEach((link, index) => {
      if (link.url && !isValidUrl(link.url)) {
        errors[`socialLink_${index}`] = 'Invalid URL format';
      }
    });
    
    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      toast({ title: 'Validation failed', description: 'Please fix URL errors', variant: 'destructive' });
      return;
    }

    try {
      setSavingSections((prev) => ({ ...prev, optional: true }));
      await apiRequest('/api/profile/me', {
        method: 'PUT',
        token,
        body: {
          shortBio: formData.shortBio,
          personalSocialMediaLinks: formData.personalSocialMediaLinks.filter((l) => l.url || l.name)
        }
      });
      setInitialFormData(formData);
      toast({ title: 'Saved', description: 'Optional details updated successfully.' });
    } catch (error) {
      toast({ title: 'Save failed', description: (error as Error).message, variant: 'destructive' });
    } finally {
      setSavingSections((prev) => ({ ...prev, optional: false }));
    }
  };

  const handleVerifyEmailOtp = async () => {
    if (!token || emailOtpValue.length !== 6) {
      setEmailOtpError('Please enter a valid 6-digit OTP');
      return;
    }
    try {
      setEmailOtpSubmitting(true);
      await apiRequest('/api/auth/verify-otp', {
        method: 'POST',
        token,
        body: { email: formData.emailAddress, otp: emailOtpValue }
      });
      setEmailVerified(true);
      setEmailOtpModalOpen(false);
      setEmailOtpValue('');
      toast({ title: 'Verified', description: 'Email verified successfully' });
      // Now save the personal data
      await handleSavePersonal();
    } catch (error) {
      setEmailOtpError((error as Error).message);
    } finally {
      setEmailOtpSubmitting(false);
    }
  };

  const handleVerifyPhoneOtp = async () => {
    if (!token || phoneOtpValue.length !== 6) {
      setPhoneOtpError('Please enter a valid 6-digit OTP');
      return;
    }
    try {
      setPhoneOtpSubmitting(true);
      await apiRequest('/api/auth/verify-otp', {
        method: 'POST',
        token,
        body: { phone: formData.phoneNumber, otp: phoneOtpValue }
      });
      setPhoneVerified(true);
      setPhoneOtpModalOpen(false);
      setPhoneOtpValue('');
      toast({ title: 'Verified', description: 'Phone verified successfully' });
      // Now save the personal data
      await handleSavePersonal();
    } catch (error) {
      setPhoneOtpError((error as Error).message);
    } finally {
      setPhoneOtpSubmitting(false);
    }
  };

  const handleResendEmailOtp = async () => {
    if (!token) return;
    try {
      await apiRequest('/api/auth/send-otp', {
        method: 'POST',
        token,
        body: { email: formData.emailAddress }
      });
      setEmailOtpCountdown(60);
      setEmailOtpCanResend(false);
      setEmailOtpValue('');
      setEmailOtpError('');
      toast({ title: 'OTP sent', description: 'Check your email for the OTP' });
    } catch (error) {
      toast({ title: 'Error', description: (error as Error).message, variant: 'destructive' });
    }
  };

  const handleResendPhoneOtp = async () => {
    if (!token) return;
    try {
      await apiRequest('/api/auth/send-otp', {
        method: 'POST',
        token,
        body: { phone: formData.phoneNumber }
      });
      setPhoneOtpCountdown(60);
      setPhoneOtpCanResend(false);
      setPhoneOtpValue('');
      setPhoneOtpError('');
      toast({ title: 'OTP sent', description: 'Check your phone for the OTP' });
    } catch (error) {
      toast({ title: 'Error', description: (error as Error).message, variant: 'destructive' });
    }
  };

  const resetFormData = () => {
    setFormData(initialFormData);
    setValidationErrors({});
    toast({ title: 'Reset', description: 'Form reset to last saved values' });
  };

  const addSocialMediaLink = () => {
    if (formData.personalSocialMediaLinks.length < MAX_PERSONAL_SOCIAL_MEDIA_LINKS) {
      setFormData((prev) => ({
        ...prev,
        personalSocialMediaLinks: [...prev.personalSocialMediaLinks, { name: '', url: '' }]
      }));
    }
  };

  const removeSocialMediaLink = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      personalSocialMediaLinks: prev.personalSocialMediaLinks.filter((_, i) => i !== index)
    }));
  };

  const mapProfileDataToForm = (profile: any) => {
    const normalizedLinks = normalizePersonalSocialMediaLinks(profile?.personalSocialMediaLinks);
    setFormData({
      fullName: profile?.fullName || '',
      userId: profile?.userId || '',
      profilePhoto: profile?.profilePhoto || null,
      emailAddress: profile?.emailAddress || '',
      phoneNumber: profile?.phoneNumber || '',
      dateOfBirth: profile?.dateOfBirth || '',
      gender: profile?.gender || '',
      nationality: profile?.nationality || '',
      alternateContactNumber: profile?.alternateContactNumber || '',
      addressCountry: profile?.address?.country || '',
      addressState: profile?.address?.state || '',
      addressCity: profile?.address?.city || '',
      addressPostalCode: profile?.address?.postalCode || '',
      addressFullLine: profile?.address?.fullAddressLine || '',
      addressLatitude: profile?.address?.latitude?.toString() || '',
      addressLongitude: profile?.address?.longitude?.toString() || '',
      addressAltitude: profile?.address?.altitude?.toString() || '',
      shortBio: profile?.shortBio || '',
      personalSocialMediaLinks: normalizedLinks
    });
    setEmailVerified(profile?.emailVerified || false);
    setPhoneVerified(profile?.phoneVerified || false);
  };

  const handleRefreshData = async () => {
    if (!token) return;
    try {
      setLoading(true);
      const response = await apiRequest('/api/profile/me', {
        method: 'GET',
        token
      });

      const profile = response?.profile || response || {};
      mapProfileDataToForm(profile);
      setInitialFormData(profile);
      toast({ title: 'Refreshed', description: 'Profile data refreshed successfully.' });
    } catch (error) {
      toast({ title: 'Refresh failed', description: (error as Error).message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const setSocialMediaLink = (index: number, field: keyof SocialMediaLink, value: string) => {
    setFormData((prev) => ({
      ...prev,
      personalSocialMediaLinks: prev.personalSocialMediaLinks.map((link, i) =>
        i === index
          ? field === 'url'
            ? { ...link, url: value, name: link.name || inferSocialMediaNameFromUrl(value) }
            : { ...link, [field]: value }
          : link
      )
    }));
  };

  // if (loading) {
  //   return (
  //     <div className="flex items-center justify-center min-h-[400px]">
  //       <LoadingSpinner size="lg" />
  //     </div>
  //   );
  // }

  return (
    <>
      <Helmet>
        <title>Profile Information - Seller Dashboard</title>
      </Helmet>

      <div className="mx-auto w-full max-w-7xl space-y-6 pb-8">
        <div className="relative overflow-hidden rounded-3xl border border-blue-200/50 bg-gradient-to-br from-white via-blue-50 to-blue-600 px-6 py-8 shadow-[0_24px_80px_rgba(59,130,246,0.15)] sm:px-8">
          <div className="absolute -right-24 -top-24 h-56 w-56 rounded-full bg-blue-400/10 blur-3xl" />
          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-200/30 bg-blue-50/40 px-3 py-1 text-xs font-medium text-blue-700/80 backdrop-blur">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Personal account profile
              </div>
              <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl text-slate-900">Profile Information</h1>
              <p className="max-w-2xl text-sm leading-6 text-slate-700 sm:text-base">
                Manage your identity, contact details, address, and optional public links from a cleaner, more responsive workspace.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={handleRefreshData}
                disabled={loading}
                className="gap-2 rounded-xl border-blue-300 bg-blue-500 text-white hover:bg-blue-600 shadow-md"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>
          </div>
        </div>
        {/* Personal Information */}
        <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-6 space-y-4 shadow-sm">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Personal Details</h2>
            <p className="mt-1 text-sm text-slate-500">Core identity and verification information.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <FormInput label="Full Name" value={formData.fullName} onChange={setField('fullName')} disabled={savingSections.personal} />
              {validationErrors.fullName && <p className="text-red-600 text-xs mt-1 flex gap-1 items-center"><AlertCircle className="w-3 h-3" /> {validationErrors.fullName}</p>}
            </div>
            <div>
              <FormInput label="Email Address" type="email" value={formData.emailAddress} onChange={setField('emailAddress')} disabled={savingSections.personal} />
              {validationErrors.emailAddress && <p className="text-red-600 text-xs mt-1 flex gap-1 items-center"><AlertCircle className="w-3 h-3" /> {validationErrors.emailAddress}</p>}
            </div>
            <div>
              <FormInput label="Phone Number" type="tel" value={formData.phoneNumber} onChange={setField('phoneNumber')} disabled={savingSections.personal} />
              {validationErrors.phoneNumber && <p className="text-red-600 text-xs mt-1 flex gap-1 items-center"><AlertCircle className="w-3 h-3" /> {validationErrors.phoneNumber}</p>}
            </div>
            <FormInput label="Alternate Contact" type="tel" value={formData.alternateContactNumber} onChange={setField('alternateContactNumber')} disabled={savingSections.personal} />
            <FormInput label="Date of Birth" type="date" value={formData.dateOfBirth} onChange={setField('dateOfBirth')} disabled={savingSections.personal} />
            <FormSelect
              label="Gender"
              value={formData.gender}
              onChange={setField('gender')}
              disabled={savingSections.personal}
              options={[
                { value: '', label: 'Select Gender' },
                { value: 'male', label: 'Male' },
                { value: 'female', label: 'Female' },
                { value: 'other', label: 'Other' }
              ]}
            />
            <FormSelect
              label="Nationality"
              value={formData.nationality}
              onChange={setField('nationality')}
              disabled={savingSections.personal}
              options={[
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
                { value: 'other', label: 'Other' }
              ]}
            />
            <FileUploadField
              label="Profile Photo"
              disabled={savingSections.personal}
              onFilesSelected={(files) => {
                if (files?.[0]) {
                  const file = files[0];
                  setFormData((prev) => ({ ...prev, profilePhoto: file }));
                  // Show preview
                  const reader = new FileReader();
                  reader.onload = (e) => {
                    if (typeof e.target?.result === 'string') {
                      setProfilePhotoPreview(e.target.result);
                    }
                  };
                  reader.readAsDataURL(file);
                }
              }}
              onError={(error) => toast({ title: 'Upload error', description: error, variant: 'destructive' })}
            />
          </div>

          <div className="flex flex-wrap gap-3">
            <Button onClick={handleSavePersonal} disabled={savingSections.personal} className="rounded-xl bg-slate-900 px-5 text-white shadow-sm hover:bg-slate-800">
              {savingSections.personal ? 'Saving...' : 'Save Personal Details'}
            </Button>
            {hasUnsavedChanges && (
              <Button onClick={resetFormData} variant="outline" disabled={savingSections.personal} className="rounded-xl">
                Reset Changes
              </Button>
            )}
          </div>
        </div>

        {/* Profile Photo Preview */}
        {profilePhotoPreview && (
          <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-slate-900">Profile Photo Preview</h2>
            <img src={profilePhotoPreview} alt="Profile" className="h-36 w-36 rounded-2xl object-cover ring-4 ring-slate-100" />
          </div>
        )}

        {/* Address Information */}
        <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-6 space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Address Information</h2>
              <p className="text-sm text-slate-500">Location data used across shop and business views.</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleUseCurrentLocation}
              disabled={locatingAddress || savingSections.address}
              className="gap-2 rounded-xl"
            >
              <MapPin className="w-4 h-4" />
              {locatingAddress ? 'Detecting...' : 'Use Current Location'}
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormInput label="Country" value={formData.addressCountry} onChange={setField('addressCountry')} disabled={savingSections.address} />
            <FormInput label="State/Region" value={formData.addressState} onChange={setField('addressState')} disabled={savingSections.address} />
            <FormInput label="City" value={formData.addressCity} onChange={setField('addressCity')} disabled={savingSections.address} />
            <FormInput label="Postal Code" value={formData.addressPostalCode} onChange={setField('addressPostalCode')} disabled={savingSections.address} />
            <div className="md:col-span-2">
              <FormInput label="Full Address" value={formData.addressFullLine} onChange={setField('addressFullLine')} disabled={savingSections.address} />
            </div>
            <FormInput label="Latitude" type="number" value={formData.addressLatitude} onChange={setField('addressLatitude')} disabled={savingSections.address} />
            <FormInput label="Longitude" type="number" value={formData.addressLongitude} onChange={setField('addressLongitude')} disabled={savingSections.address} />
            <FormInput label="Altitude (meters)" type="number" value={formData.addressAltitude} onChange={setField('addressAltitude')} disabled={savingSections.address} />
          </div>

          <div className="flex flex-wrap gap-3">
            <Button onClick={handleSaveAddress} disabled={savingSections.address} className="rounded-xl bg-slate-900 px-5 text-white shadow-sm hover:bg-slate-800">
              {savingSections.address ? 'Saving...' : 'Save Address'}
            </Button>
            {hasUnsavedChanges && (
              <Button onClick={resetFormData} variant="outline" disabled={savingSections.address} className="rounded-xl">
                Reset Changes
              </Button>
            )}
          </div>
        </div>

        {/* Optional Information */}
        <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-6 space-y-4 shadow-sm">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Optional Information</h2>
            <p className="mt-1 text-sm text-slate-500">Short bio and personal links for richer seller profiles.</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Short Bio ({formData.shortBio.length}/{MAX_BIO_LENGTH})
            </label>
            <textarea
              value={formData.shortBio}
              onChange={(e) => {
                const value = e.target.value.slice(0, MAX_BIO_LENGTH);
                setFormData((prev) => ({ ...prev, shortBio: value }));
              }}
              disabled={savingSections.optional}
              rows={4}
              maxLength={MAX_BIO_LENGTH}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-slate-900 focus:ring-1 focus:ring-slate-900 disabled:bg-slate-50"
              placeholder="Tell us about yourself..."
            />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-gray-700">Social Media Links</label>
              <Button
                variant="outline"
                size="sm"
                onClick={addSocialMediaLink}
                disabled={formData.personalSocialMediaLinks.length >= MAX_PERSONAL_SOCIAL_MEDIA_LINKS || savingSections.optional}
                className="gap-1 rounded-xl"
              >
                <Plus className="w-4 h-4" /> Add Link
              </Button>
            </div>

            {formData.personalSocialMediaLinks.map((link, index) => (
              <div key={index} className="space-y-1">
                <div className="flex gap-2">
                  <FormInput
                    placeholder="Platform"
                    value={link.name}
                    onChange={(e) => setSocialMediaLink(index, 'name', e.target.value)}
                    disabled={savingSections.optional}
                  />
                  <FormInput
                    placeholder="https://..."
                    value={link.url}
                    onChange={(e) => setSocialMediaLink(index, 'url', e.target.value)}
                    disabled={savingSections.optional}
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => removeSocialMediaLink(index)}
                    disabled={savingSections.optional}
                    className="px-2"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
                {validationErrors[`socialLink_${index}`] && (
                  <div className="flex gap-1 text-red-600 text-xs items-center">
                    <AlertCircle className="w-3 h-3" />
                    {validationErrors[`socialLink_${index}`]}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3">
            <Button onClick={handleSaveOptional} disabled={savingSections.optional} className="rounded-xl bg-slate-900 px-5 text-white shadow-sm hover:bg-slate-800">
              {savingSections.optional ? 'Saving...' : 'Save Optional Details'}
            </Button>
            {hasUnsavedChanges && (
              <Button onClick={resetFormData} variant="outline" disabled={savingSections.optional} className="rounded-xl">
                Reset Changes
              </Button>
            )}
          </div>
        </div>

        {/* Email OTP Verification Modal */}
        {emailOtpModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white/95 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.2)]">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Verify Email</h3>
                <button onClick={() => setEmailOtpModalOpen(false)} className="text-slate-400 transition-colors hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="mb-4 text-sm text-slate-600">Enter the 6-digit OTP sent to {formData.emailAddress}</p>
              <div className="mb-4">
                <OTPInput value={emailOtpValue} onChange={setEmailOtpValue} length={6} />
              </div>
              {emailOtpError && (
                <div className="flex gap-2 text-red-600 text-sm mb-4 items-center">
                  <AlertCircle className="w-4 h-4" />
                  {emailOtpError}
                </div>
              )}
              <div className="space-y-3">
                <Button onClick={handleVerifyEmailOtp} disabled={emailOtpSubmitting || emailOtpValue.length !== 6} className="w-full rounded-xl bg-slate-900 text-white hover:bg-slate-800">
                  {emailOtpSubmitting ? 'Verifying...' : 'Verify'}
                </Button>
                <Button onClick={handleResendEmailOtp} disabled={!emailOtpCanResend} variant="outline" className="w-full rounded-xl">
                  {emailOtpCanResend ? 'Resend OTP' : `Resend in ${emailOtpCountdown}s`}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Phone OTP Verification Modal */}
        {phoneOtpModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white/95 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.2)]">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Verify Phone</h3>
                <button onClick={() => setPhoneOtpModalOpen(false)} className="text-slate-400 transition-colors hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="mb-4 text-sm text-slate-600">Enter the 6-digit OTP sent to {formData.phoneNumber}</p>
              <div className="mb-4">
                <OTPInput value={phoneOtpValue} onChange={setPhoneOtpValue} length={6} />
              </div>
              {phoneOtpError && (
                <div className="flex gap-2 text-red-600 text-sm mb-4 items-center">
                  <AlertCircle className="w-4 h-4" />
                  {phoneOtpError}
                </div>
              )}
              <div className="space-y-3">
                <Button onClick={handleVerifyPhoneOtp} disabled={phoneOtpSubmitting || phoneOtpValue.length !== 6} className="w-full rounded-xl bg-slate-900 text-white hover:bg-slate-800">
                  {phoneOtpSubmitting ? 'Verifying...' : 'Verify'}
                </Button>
                <Button onClick={handleResendPhoneOtp} disabled={!phoneOtpCanResend} variant="outline" className="w-full rounded-xl">
                  {phoneOtpCanResend ? 'Resend OTP' : `Resend in ${phoneOtpCountdown}s`}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default Profileinfo;
