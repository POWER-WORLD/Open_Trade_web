import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { FormInput } from '@/components/ui/form-input';
import { FormSelect } from '@/components/ui/form-select';
import { Button } from '@/components/ui/button';
import { OTPInput } from '@/components/ui/otp-input';
import { FileUploadField } from '@/components/ui/file-upload-field';
import { useAuth } from '@/contexts/AuthContext';
import { apiRequest } from '@/services/apiClient';
import { buildCloudinaryUrl } from '@/services/cloudinary';
import { useToast } from '@/components/ui/use-toast';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { Plus, Trash2, MapPin, X, AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';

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

const formatDateForInput = (val: unknown): string => {
  if (!val) return '';
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (trimmed.includes('T')) {
      return trimmed.split('T')[0];
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      return trimmed;
    }
    const d = new Date(trimmed);
    if (!isNaN(d.getTime())) {
      return d.toISOString().split('T')[0];
    }
    return trimmed.slice(0, 10);
  }
  if (val instanceof Date && !isNaN(val.getTime())) {
    return val.toISOString().split('T')[0];
  }
  return '';
};

interface ProfileFormData {
  seller_full_name: string;
  seller_id: string;
  seller_profile_image: string | null;
  seller_email: string;
  seller_phone_number: string;
  seller_date_of_birth: string;
  gender: string;
  nationality: string;
  alternateContactNumber: string;
  addressCountry: string;
  addressState: string;
  addressCity: string;
  address_pin_code: string;
  address_line_1: string;
  addressLatitude: string;
  addressLongitude: string;
  addressAltitude: string;
  shortBio: string;
  personalSocialMediaLinks: SocialMediaLink[];
}

const VerificationBadge = ({ verified }: { verified?: boolean }) => {
  if (verified) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2 py-0.5 text-xs font-semibold text-green-700 ring-1 ring-inset ring-green-600/20">
        <CheckCircle2 className="w-3 h-3" /> Verified
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700 ring-1 ring-inset ring-red-600/20">
      <AlertCircle className="w-3 h-3" /> Unverified
    </span>
  );
};

const Profileinfo: React.FC = () => {
  const { token, setCurrentUserData } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [savingSections, setSavingSections] = useState({ personal: false, address: false, optional: false });
  const [locatingAddress, setLocatingAddress] = useState(false);
  const [formData, setFormData] = useState<ProfileFormData>({
    seller_full_name: '',
    seller_id: '',
    seller_profile_image: null,
    seller_email: '',
    seller_phone_number: '',
    seller_date_of_birth: '',
    gender: '',
    nationality: '',
    alternateContactNumber: '',
    addressCountry: '',
    addressState: '',
    addressCity: '',
    address_pin_code: '',
    address_line_1: '',
    addressLatitude: '',
    addressLongitude: '',
    addressAltitude: '',
    shortBio: '',
    personalSocialMediaLinks: [{ name: '', url: '' }]
  });
  const [initialFormData, setInitialFormData] = useState<ProfileFormData>(formData);
  const [profilePhotoPreview, setProfilePhotoPreview] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  // Email OTP verification state
  const [originalEmail, setOriginalEmail] = useState('');
  const [emailVerified, setEmailVerified] = useState(true);

  // Phone OTP verification state
  const [originalPhone, setOriginalPhone] = useState('');
  const [phoneVerified, setPhoneVerified] = useState(true);

  // Email Update Modal State
  const [emailUpdateModalOpen, setEmailUpdateModalOpen] = useState(false);
  const [newEmailVal, setNewEmailVal] = useState('');
  const [emailOtpSent, setEmailOtpSent] = useState(false);
  const [emailUpdateOtp, setEmailUpdateOtp] = useState('');
  const [emailUpdateOtpError, setEmailUpdateOtpError] = useState('');
  const [emailUpdateSubmitting, setEmailUpdateSubmitting] = useState(false);
  const [emailUpdateCountdown, setEmailUpdateCountdown] = useState(0);
  const [emailUpdateCanResend, setEmailUpdateCanResend] = useState(false);

  // Phone Update Modal State
  const [phoneUpdateModalOpen, setPhoneUpdateModalOpen] = useState(false);
  const [newPhoneVal, setNewPhoneVal] = useState('');
  const [phoneOtpSent, setPhoneOtpSent] = useState(false);
  const [phoneUpdateOtp, setPhoneUpdateOtp] = useState('');
  const [phoneUpdateOtpError, setPhoneUpdateOtpError] = useState('');
  const [phoneUpdateSubmitting, setPhoneUpdateSubmitting] = useState(false);
  const [phoneUpdateCountdown, setPhoneUpdateCountdown] = useState(0);
  const [phoneUpdateCanResend, setPhoneUpdateCanResend] = useState(false);

  const setField = (field: keyof ProfileFormData) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const value = (event.target as HTMLInputElement).type === 'checkbox' ? (event.target as HTMLInputElement).checked : event.target.value;
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (validationErrors[field]) {
      setValidationErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  // Email update countdown timer effect
  useEffect(() => {
    if (emailUpdateCountdown <= 0) {
      setEmailUpdateCanResend(true);
      return;
    }
    const timer = setInterval(() => {
      setEmailUpdateCountdown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [emailUpdateCountdown]);

  // Phone update countdown timer effect
  useEffect(() => {
    if (phoneUpdateCountdown <= 0) {
      setPhoneUpdateCanResend(true);
      return;
    }
    const timer = setInterval(() => {
      setPhoneUpdateCountdown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [phoneUpdateCountdown]);

  const hasUnsavedChanges = useMemo(() => {
    const keys = Object.keys(formData) as Array<keyof ProfileFormData>;
    for (const key of keys) {
      if (key === 'personalSocialMediaLinks') {
        const currentLinks = formData.personalSocialMediaLinks || [];
        const initialLinks = initialFormData.personalSocialMediaLinks || [];
        if (currentLinks.length !== initialLinks.length) return true;
        for (let i = 0; i < currentLinks.length; i += 1) {
          if (currentLinks[i]?.name !== initialLinks[i]?.name || currentLinks[i]?.url !== initialLinks[i]?.url) {
            return true;
          }
        }
        continue;
      }
      if (formData[key] !== initialFormData[key]) {
        return true;
      }
    }
    return false;
  }, [formData, initialFormData]);

  const hasUnsavedChangesRef = useRef(hasUnsavedChanges);
  hasUnsavedChangesRef.current = hasUnsavedChanges;

  // Warn user about unsaved changes
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChangesRef.current) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, []);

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
        address_pin_code: geocoded.postalCode,
        address_line_1: geocoded.displayName,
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
        seller_full_name: profile.seller_full_name || profile.full_name || '',
        seller_id: profile.seller_id || profile.user_id || '',
        seller_profile_image: profile.seller_profile_image || null,
        seller_email: profile.seller_email || profile.email || '',
        seller_phone_number: profile.seller_phone_number || profile.phone || '',
        seller_date_of_birth: formatDateForInput(profile.seller_date_of_birth || profile.date_of_birth),
        gender: profile.seller_gender || profile.gender || '',
        nationality: profile.seller_nationality || profile.nationality || '',
        alternateContactNumber: profile.seller_alternate_contact_number || profile.alternate_contact_number || '',
        addressCountry: profile.seller_personal_address?.address_country || profile.personal_address?.address_country || profile.address?.country || '',
        addressState: profile.seller_personal_address?.address_state || profile.personal_address?.address_state || profile.address?.state || '',
        addressCity: profile.seller_personal_address?.address_city || profile.personal_address?.address_city || profile.address?.city || '',
        address_pin_code: profile.seller_personal_address?.address_pin_code || profile.personal_address?.address_pin_code || profile.address?.postalCode || '',
        address_line_1: profile.seller_personal_address?.address_line_1 || profile.personal_address?.address_line_1 || profile.address?.fullAddressLine || profile.address?.fullLine || '',
        addressLatitude: profile.seller_personal_address?.latitude ? String(profile.seller_personal_address.latitude) : profile.personal_address?.latitude ? String(profile.personal_address.latitude) : '',
        addressLongitude: profile.seller_personal_address?.longitude ? String(profile.seller_personal_address.longitude) : profile.personal_address?.longitude ? String(profile.personal_address.longitude) : '',
        addressAltitude: profile.seller_personal_address?.altitude ? String(profile.seller_personal_address.altitude) : profile.personal_address?.altitude ? String(profile.personal_address.altitude) : '',
        shortBio: profile.seller_short_bio || profile.short_bio || '',
        personalSocialMediaLinks: normalizePersonalSocialMediaLinks(profile.seller_social_media_links || profile.social_media_links || profile.personalSocialMediaLinks)
      };

      if (newFormData.personalSocialMediaLinks.length === 0) {
        newFormData.personalSocialMediaLinks = [{ name: '', url: '' }];
      }

      setFormData(newFormData);
      setInitialFormData(newFormData);
      if (profile.seller_profile_image) {
        setProfilePhotoPreview(profile.seller_profile_image);
      }

      setOriginalEmail(profile.seller_email || profile.email || '');
      setOriginalPhone(profile.seller_phone_number || profile.phone || '');
      setEmailVerified(profile.email_verified !== false && profile.emailVerified !== false);
      setPhoneVerified(profile.phone_verified !== false && profile.phoneVerified !== false);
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
    if (!formData.seller_full_name.trim()) errors.seller_full_name = 'Full name is required';
    
    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      toast({ title: 'Validation failed', description: 'Please correct the errors', variant: 'destructive' });
      return;
    }

    try {
      setSavingSections((prev) => ({ ...prev, personal: true }));
      
      const response = await apiRequest('/api/profile/me', {
        method: 'PUT',
        token,
        body: {
          seller_full_name: formData.seller_full_name,
          seller_profile_image: typeof formData.seller_profile_image === 'string' ? formData.seller_profile_image : (formData.seller_profile_image === null ? null : undefined),
          seller_date_of_birth: formData.seller_date_of_birth || undefined,
          seller_gender: formData.gender || undefined,
          seller_nationality: formData.nationality || undefined,
          seller_alternate_contact_number: formData.alternateContactNumber || undefined
        }
      });
      
      if (response?.profile) {
        setCurrentUserData(response.profile);
      }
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
      const response = await apiRequest('/api/profile/me', {
        method: 'PUT',
        token,
        body: {
          seller_personal_address: {
            address_country: formData.addressCountry,
            address_state: formData.addressState,
            address_city: formData.addressCity,
            address_pin_code: formData.address_pin_code,
            address_line_1: formData.address_line_1,
            latitude: formData.addressLatitude ? Number(formData.addressLatitude) : undefined,
            longitude: formData.addressLongitude ? Number(formData.addressLongitude) : undefined,
            altitude: formData.addressAltitude ? Number(formData.addressAltitude) : undefined
          }
        }
      });
      if (response?.profile) {
        setCurrentUserData(response.profile);
      }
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
      const response = await apiRequest('/api/profile/me', {
        method: 'PUT',
        token,
        body: {
          seller_short_bio: formData.shortBio,
          seller_social_media_links: formData.personalSocialMediaLinks.filter((l) => l.url || l.name)
        }
      });
      if (response?.profile) {
        setCurrentUserData(response.profile);
      }
      setInitialFormData(formData);
      toast({ title: 'Saved', description: 'Optional details updated successfully.' });
    } catch (error) {
      toast({ title: 'Save failed', description: (error as Error).message, variant: 'destructive' });
    } finally {
      setSavingSections((prev) => ({ ...prev, optional: false }));
    }
  };

  // Email Update Handlers
  const handleRequestEmailOtp = async (emailToVerify?: string | React.MouseEvent) => {
    const targetEmail = typeof emailToVerify === 'string' ? emailToVerify : newEmailVal.trim();
    if (!targetEmail || !isValidEmail(targetEmail)) {
      setEmailUpdateOtpError('Please enter a valid email address');
      return;
    }

    try {
      setEmailUpdateSubmitting(true);
      setEmailUpdateOtpError('');
      await apiRequest('/api/auth/request-contact-change-otp', {
        method: 'POST',
        token,
        body: { type: 'email', newValue: targetEmail }
      });
      setEmailOtpSent(true);
      setEmailUpdateCountdown(60);
      setEmailUpdateCanResend(false);
      setEmailUpdateOtp('');
      toast({ title: 'OTP Sent', description: `A verification code has been sent to ${targetEmail}` });
    } catch (error) {
      setEmailUpdateOtpError(error instanceof Error ? error.message : 'Failed to send OTP');
    } finally {
      setEmailUpdateSubmitting(false);
    }
  };

  const startVerifyCurrentEmail = () => {
    if (!originalEmail) return;
    setNewEmailVal(originalEmail);
    setEmailOtpSent(false);
    setEmailUpdateOtp('');
    setEmailUpdateOtpError('');
    setEmailUpdateModalOpen(true);
    handleRequestEmailOtp(originalEmail);
  };

  const handleVerifyEmailUpdate = async () => {
    if (emailUpdateOtp.length !== 6) {
      setEmailUpdateOtpError('Please enter a 6-digit OTP');
      return;
    }

    try {
      setEmailUpdateSubmitting(true);
      setEmailUpdateOtpError('');
      const response = await apiRequest('/api/auth/verify-contact-change-otp', {
        method: 'POST',
        token,
        body: { type: 'email', newValue: newEmailVal.trim(), otp: emailUpdateOtp }
      }) as { seller?: any };

      if (response?.seller) {
        setCurrentUserData(response.seller);
      }

      setOriginalEmail(newEmailVal.trim());
      setFormData((prev) => ({ ...prev, seller_email: newEmailVal.trim() }));
      setEmailVerified(true);
      setEmailUpdateModalOpen(false);
      setNewEmailVal('');
      setEmailOtpSent(false);
      setEmailUpdateOtp('');
      toast({ title: 'Email Updated', description: 'Your email address has been updated successfully' });
    } catch (error) {
      setEmailUpdateOtpError(error instanceof Error ? error.message : 'Verification failed');
    } finally {
      setEmailUpdateSubmitting(false);
    }
  };

  // Phone Update Handlers
  const handleRequestPhoneOtp = async (phoneToVerify?: string | React.MouseEvent) => {
    const targetPhone = typeof phoneToVerify === 'string' ? phoneToVerify : newPhoneVal.trim();
    if (!targetPhone || !isValidPhone(targetPhone)) {
      setPhoneUpdateOtpError('Please enter a valid phone number (at least 10 digits)');
      return;
    }

    try {
      setPhoneUpdateSubmitting(true);
      setPhoneUpdateOtpError('');
      await apiRequest('/api/auth/request-contact-change-otp', {
        method: 'POST',
        token,
        body: { type: 'phone', newValue: targetPhone }
      });
      setPhoneOtpSent(true);
      setPhoneUpdateCountdown(60);
      setPhoneUpdateCanResend(false);
      setPhoneUpdateOtp('');
      toast({ title: 'OTP Sent', description: `A verification code has been sent to ${targetPhone}` });
    } catch (error) {
      setPhoneUpdateOtpError(error instanceof Error ? error.message : 'Failed to send OTP');
    } finally {
      setPhoneUpdateSubmitting(false);
    }
  };

  const startVerifyCurrentPhone = () => {
    if (!originalPhone) return;
    setNewPhoneVal(originalPhone);
    setPhoneOtpSent(false);
    setPhoneUpdateOtp('');
    setPhoneUpdateOtpError('');
    setPhoneUpdateModalOpen(true);
    handleRequestPhoneOtp(originalPhone);
  };

  const handleVerifyPhoneUpdate = async () => {
    if (phoneUpdateOtp.length !== 6) {
      setPhoneUpdateOtpError('Please enter a 6-digit OTP');
      return;
    }

    try {
      setPhoneUpdateSubmitting(true);
      setPhoneUpdateOtpError('');
      const response = await apiRequest('/api/auth/verify-contact-change-otp', {
        method: 'POST',
        token,
        body: { type: 'phone', newValue: newPhoneVal.trim(), otp: phoneUpdateOtp }
      }) as { seller?: any };

      if (response?.seller) {
        setCurrentUserData(response.seller);
      }

      setOriginalPhone(newPhoneVal.trim());
      setFormData((prev) => ({ ...prev, seller_phone_number: newPhoneVal.trim() }));
      setPhoneVerified(true);
      setPhoneUpdateModalOpen(false);
      setNewPhoneVal('');
      setPhoneOtpSent(false);
      setPhoneUpdateOtp('');
      toast({ title: 'Phone Updated', description: 'Your phone number has been updated successfully' });
    } catch (error) {
      setPhoneUpdateOtpError(error instanceof Error ? error.message : 'Verification failed');
    } finally {
      setPhoneUpdateSubmitting(false);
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
    const normalizedLinks = normalizePersonalSocialMediaLinks(profile?.seller_social_media_links || profile?.social_media_links);
    const photo = profile?.seller_profile_image || null;
    const formVals: ProfileFormData = {
      seller_full_name: profile?.seller_full_name || profile?.full_name || '',
      seller_id: profile?.seller_id || profile?.user_id || '',
      seller_profile_image: photo,
      seller_email: profile?.seller_email || profile?.email || '',
      seller_phone_number: profile?.seller_phone_number || profile?.phone || '',
      seller_date_of_birth: formatDateForInput(profile?.seller_date_of_birth || profile?.date_of_birth),
      gender: profile?.seller_gender || profile?.gender || '',
      nationality: profile?.seller_nationality || profile?.nationality || '',
      alternateContactNumber: profile?.seller_alternate_contact_number || profile?.alternate_contact_number || '',
      addressCountry: profile?.seller_personal_address?.address_country || profile?.personal_address?.address_country || profile?.address?.country || '',
      addressState: profile?.seller_personal_address?.address_state || profile?.personal_address?.address_state || profile?.address?.state || '',
      addressCity: profile?.seller_personal_address?.address_city || profile?.personal_address?.address_city || profile?.address?.city || '',
      address_pin_code: profile?.seller_personal_address?.address_pin_code || profile?.personal_address?.address_pin_code || profile?.address?.postalCode || '',
      address_line_1: profile?.seller_personal_address?.address_line_1 || profile?.personal_address?.address_line_1 || profile?.address?.fullAddressLine || profile?.address?.fullLine || '',
      addressLatitude: profile?.seller_personal_address?.latitude?.toString() || profile?.personal_address?.latitude?.toString() || '',
      addressLongitude: profile?.seller_personal_address?.longitude?.toString() || profile?.personal_address?.longitude?.toString() || '',
      addressAltitude: profile?.seller_personal_address?.altitude?.toString() || profile?.personal_address?.altitude?.toString() || '',
      shortBio: profile?.seller_short_bio || profile?.short_bio || '',
      personalSocialMediaLinks: normalizedLinks.length > 0 ? normalizedLinks : [{ name: '', url: '' }]
    };
    setFormData(formVals);
    setProfilePhotoPreview(photo);
    setEmailVerified(profile?.email_verified !== false && profile?.emailVerified !== false);
    setPhoneVerified(profile?.phone_verified !== false && profile?.phoneVerified !== false);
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
        <PageHeader
          title="Profile Information"
          subtitle="Manage your identity, contact details, address, and optional public links from a cleaner, more responsive workspace."
          variant="simple"
          badgeText="Personal account profile"
          badgeIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
          breadcrumbs={[
            { label: 'Home', href: '/seller' },
            { label: 'Settings', href: '/seller/settings/Profileinfo' },
            { label: 'Profile' }
          ]}
          actions={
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
          }
        />
        {/* Personal Information */}
        <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-6 space-y-4 shadow-sm">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Personal Details</h2>
            <p className="mt-1 text-sm text-slate-500">Core identity and verification information.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <FormInput label="Full Name" value={formData.seller_full_name} onChange={setField('seller_full_name')} disabled={savingSections.personal} />
              {validationErrors.seller_full_name && <p className="text-red-600 text-xs mt-1 flex gap-1 items-center"><AlertCircle className="w-3 h-3" /> {validationErrors.seller_full_name}</p>}
            </div>
            <FormInput label="Alternate Contact" type="tel" value={formData.alternateContactNumber} onChange={setField('alternateContactNumber')} disabled={savingSections.personal} />
            <FormInput label="Date of Birth" type="date" value={formData.seller_date_of_birth} onChange={setField('seller_date_of_birth')} disabled={savingSections.personal} />
            <FormSelect
              label="Gender"
              value={formData.gender}
              onChange={setField('gender')}
              disabled={savingSections.personal}
              options={[
                { value: '', label: 'Select Gender' },
                { value: 'male', label: 'Male' },
                { value: 'female', label: 'Female' },
                { value: 'other', label: 'Other' },
                { value: 'non_binary', label: 'Non-Binary' },
                { value: 'prefer_not_to_say', label: 'Prefer Not to Say' }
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
              uploadFolder="openedtrade/sellers"
              value={typeof formData.seller_profile_image === 'string' ? formData.seller_profile_image : null}
              previewUrl={profilePhotoPreview || (typeof formData.seller_profile_image === 'string' ? formData.seller_profile_image : undefined)}
              buttonLabel="Upload Photo"
              onChange={(value) => {
                const photoUrl = typeof value === 'string' ? value : (Array.isArray(value) ? value[0] : null);
                setFormData((prev) => ({ ...prev, seller_profile_image: photoUrl }));
                setProfilePhotoPreview(photoUrl);
              }}
              onRemove={() => {
                setFormData((prev) => ({ ...prev, seller_profile_image: null }));
                setProfilePhotoPreview(null);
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

        {/* Contact Details Section */}
        <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-6 space-y-4 shadow-sm">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Contact Details</h2>
            <p className="mt-1 text-sm text-slate-500">Manage your primary email and mobile number used for notifications, security, and logging in.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Email Contact Card */}
            <div className="flex flex-col justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-5 transition-all hover:shadow-sm">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Email Address</span>
                  <VerificationBadge verified={emailVerified} />
                </div>
                <div className="text-base font-medium text-slate-800 break-all">
                  {originalEmail || 'Not configured'}
                </div>
              </div>
              <div className="mt-4 flex items-center justify-end gap-2">
                {!emailVerified && originalEmail && (
                  <Button
                    type="button"
                    onClick={startVerifyCurrentEmail}
                    className="rounded-xl bg-blue-600 text-white hover:bg-blue-700 shadow-sm"
                    size="sm"
                  >
                    Verify Email
                  </Button>
                )}
                <Button
                  type="button"
                  onClick={() => {
                    setNewEmailVal(originalEmail);
                    setEmailOtpSent(false);
                    setEmailUpdateOtp('');
                    setEmailUpdateOtpError('');
                    setEmailUpdateModalOpen(true);
                  }}
                  variant="outline"
                  size="sm"
                  className="rounded-xl border-slate-200 text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                >
                  Update Email
                </Button>
              </div>
            </div>

            {/* Phone Contact Card */}
            <div className="flex flex-col justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-5 transition-all hover:shadow-sm">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Phone Number</span>
                  <VerificationBadge verified={phoneVerified} />
                </div>
                <div className="text-base font-medium text-slate-800">
                  {originalPhone || 'Not configured'}
                </div>
              </div>
              <div className="mt-4 flex items-center justify-end gap-2">
                {!phoneVerified && originalPhone && (
                  <Button
                    type="button"
                    onClick={startVerifyCurrentPhone}
                    className="rounded-xl bg-blue-600 text-white hover:bg-blue-700 shadow-sm"
                    size="sm"
                  >
                    Verify Phone
                  </Button>
                )}
                <Button
                  type="button"
                  onClick={() => {
                    setNewPhoneVal(originalPhone);
                    setPhoneOtpSent(false);
                    setPhoneUpdateOtp('');
                    setPhoneUpdateOtpError('');
                    setPhoneUpdateModalOpen(true);
                  }}
                  variant="outline"
                  size="sm"
                  className="rounded-xl border-slate-200 text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                >
                  Update Phone
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Profile Photo Preview */}
        {profilePhotoPreview && (
          <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-slate-900">Profile Photo Preview</h2>
            <img
              src={buildCloudinaryUrl(profilePhotoPreview, { width: 288, height: 288, crop: 'fill' })}
              alt="Profile"
              width={144}
              height={144}
              loading="lazy"
              decoding="async"
              className="h-36 w-36 rounded-2xl object-cover ring-4 ring-slate-100"
            />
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
            <FormInput label="Postal Code" value={formData.address_pin_code} onChange={setField('address_pin_code')} disabled={savingSections.address} />
            <div className="md:col-span-2">
              <FormInput label="Full Address" value={formData.address_line_1} onChange={setField('address_line_1')} disabled={savingSections.address} />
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
        {emailUpdateModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4 backdrop-blur-sm animate-fade-in">
            <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white/95 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.2)] transition-all">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">
                  {emailOtpSent ? 'Verify OTP' : 'Update Email Address'}
                </h3>
                <button
                  onClick={() => setEmailUpdateModalOpen(false)}
                  disabled={emailUpdateSubmitting}
                  className="text-slate-400 transition-colors hover:text-slate-600 disabled:opacity-50"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {!emailOtpSent ? (
                <div className="space-y-4">
                  <p className="text-sm text-slate-500">
                    Enter your new email address. We will send a 6-digit OTP code to verify this address before saving it.
                  </p>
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
                      <p className="text-red-600 text-xs mt-1.5 flex gap-1 items-center">
                        <AlertCircle className="w-3.5 h-3.5" /> {emailUpdateOtpError}
                      </p>
                    )}
                  </div>
                  <div className="flex justify-end gap-3 pt-2">
                    <Button
                      variant="outline"
                      onClick={() => setEmailUpdateModalOpen(false)}
                      disabled={emailUpdateSubmitting}
                      className="rounded-xl"
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={handleRequestEmailOtp}
                      disabled={emailUpdateSubmitting || !newEmailVal.trim()}
                      className="rounded-xl bg-slate-900 text-white hover:bg-slate-800"
                    >
                      {emailUpdateSubmitting ? 'Sending OTP...' : 'Send OTP'}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-xl bg-blue-50/50 border border-blue-100 p-3 text-sm text-blue-700 flex flex-col gap-1">
                    <span className="font-medium">OTP Code Sent</span>
                    <span className="text-xs text-blue-600/90 break-all">Sent to: {newEmailVal.trim()}</span>
                  </div>
                  
                  <p className="text-sm text-slate-500">
                    Please enter the 6-digit OTP verification code.
                  </p>

                  <div className="flex justify-center py-2">
                    <OTPInput
                      value={emailUpdateOtp}
                      onChange={setEmailUpdateOtp}
                      length={6}
                    />
                  </div>

                  {emailUpdateOtpError && (
                    <p className="text-red-600 text-xs flex gap-1 items-center justify-center">
                      <AlertCircle className="w-3.5 h-3.5" /> {emailUpdateOtpError}
                    </p>
                  )}

                  <div className="space-y-3 pt-2">
                    <Button
                      onClick={handleVerifyEmailUpdate}
                      disabled={emailUpdateSubmitting || emailUpdateOtp.length !== 6}
                      className="w-full rounded-xl bg-slate-900 text-white hover:bg-slate-800"
                    >
                      {emailUpdateSubmitting ? 'Verifying...' : 'Verify & Update Email'}
                    </Button>

                    <div className="flex items-center justify-between text-xs text-slate-500 px-1">
                      <button
                        type="button"
                        onClick={() => setEmailOtpSent(false)}
                        disabled={emailUpdateSubmitting}
                        className="text-blue-600 hover:underline hover:text-blue-700 disabled:opacity-50"
                      >
                        Change Email Address
                      </button>
                      
                      <button
                        type="button"
                        onClick={handleRequestEmailOtp}
                        disabled={!emailUpdateCanResend || emailUpdateSubmitting}
                        className="text-slate-600 font-medium hover:text-slate-900 hover:underline disabled:text-slate-400 disabled:no-underline"
                      >
                        {emailUpdateCanResend ? 'Resend OTP' : `Resend in ${emailUpdateCountdown}s`}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Phone OTP Verification Modal */}
        {phoneUpdateModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4 backdrop-blur-sm animate-fade-in">
            <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white/95 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.2)] transition-all">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">
                  {phoneOtpSent ? 'Verify OTP' : 'Update Phone Number'}
                </h3>
                <button
                  onClick={() => setPhoneUpdateModalOpen(false)}
                  disabled={phoneUpdateSubmitting}
                  className="text-slate-400 transition-colors hover:text-slate-600 disabled:opacity-50"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {!phoneOtpSent ? (
                <div className="space-y-4">
                  <p className="text-sm text-slate-500">
                    Enter your new phone number. We will send a 6-digit OTP code to verify this number before saving it.
                  </p>
                  <div>
                    <FormInput
                      label="New Phone Number"
                      type="tel"
                      placeholder="e.g., +1234567890"
                      value={newPhoneVal}
                      onChange={(e) => setNewPhoneVal(e.target.value)}
                      disabled={phoneUpdateSubmitting}
                    />
                    {phoneUpdateOtpError && (
                      <p className="text-red-600 text-xs mt-1.5 flex gap-1 items-center">
                        <AlertCircle className="w-3.5 h-3.5" /> {phoneUpdateOtpError}
                      </p>
                    )}
                  </div>
                  <div className="flex justify-end gap-3 pt-2">
                    <Button
                      variant="outline"
                      onClick={() => setPhoneUpdateModalOpen(false)}
                      disabled={phoneUpdateSubmitting}
                      className="rounded-xl"
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={handleRequestPhoneOtp}
                      disabled={phoneUpdateSubmitting || !newPhoneVal.trim()}
                      className="rounded-xl bg-slate-900 text-white hover:bg-slate-800"
                    >
                      {phoneUpdateSubmitting ? 'Sending OTP...' : 'Send OTP'}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-xl bg-blue-50/50 border border-blue-100 p-3 text-sm text-blue-700 flex flex-col gap-1">
                    <span className="font-medium">OTP Code Sent</span>
                    <span className="text-xs text-blue-600/90 break-all">Sent to: {newPhoneVal.trim()}</span>
                  </div>
                  
                  <p className="text-sm text-slate-500">
                    Please enter the 6-digit OTP verification code.
                  </p>

                  <div className="flex justify-center py-2">
                    <OTPInput
                      value={phoneUpdateOtp}
                      onChange={setPhoneUpdateOtp}
                      length={6}
                    />
                  </div>

                  {phoneUpdateOtpError && (
                    <p className="text-red-600 text-xs flex gap-1 items-center justify-center">
                      <AlertCircle className="w-3.5 h-3.5" /> {phoneUpdateOtpError}
                    </p>
                  )}

                  <div className="space-y-3 pt-2">
                    <Button
                      onClick={handleVerifyPhoneUpdate}
                      disabled={phoneUpdateSubmitting || phoneUpdateOtp.length !== 6}
                      className="w-full rounded-xl bg-slate-900 text-white hover:bg-slate-800"
                    >
                      {phoneUpdateSubmitting ? 'Verifying...' : 'Verify & Update Phone'}
                    </Button>

                    <div className="flex items-center justify-between text-xs text-slate-500 px-1">
                      <button
                        type="button"
                        onClick={() => setPhoneOtpSent(false)}
                        disabled={phoneUpdateSubmitting}
                        className="text-blue-600 hover:underline hover:text-blue-700 disabled:opacity-50"
                      >
                        Change Phone Number
                      </button>
                      
                      <button
                        type="button"
                        onClick={handleRequestPhoneOtp}
                        disabled={!phoneUpdateCanResend || phoneUpdateSubmitting}
                        className="text-slate-600 font-medium hover:text-slate-900 hover:underline disabled:text-slate-400 disabled:no-underline"
                      >
                        {phoneUpdateCanResend ? 'Resend OTP' : `Resend in ${phoneUpdateCountdown}s`}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default Profileinfo;
