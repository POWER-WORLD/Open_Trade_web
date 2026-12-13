'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { FormInput } from '@/components/ui/form-input';
import { FormSelect } from '@/components/ui/form-select';
import { CalendarSelect } from '@/components/ui/calendar-select';
import { Button } from '@/components/ui/button';
import { RichTextEditor } from '@/components/ui/rich-text-editor';
import { FileUploadField } from '@/components/ui/file-upload-field';
import { useAuth } from '@/contexts/AuthContext';
import { apiRequest } from '@/services/apiClient';
import { buildCloudinaryUrl } from '@/services/cloudinary';
import { useToast } from '@/components/ui/use-toast';
import { PageHeader } from '@/components/common/PageHeader';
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
import {
  AlertCircle,
  Clock,
  Headphones,
  Image as ImageIcon,
  MapPin,
  Phone,
  Plus,
  Store,
  Trash2,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const MAX_SHOP_GALLERY_IMAGES = 12;
const MAX_SHOP_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_SUPPORT_NUMBERS = 10;
const MAX_BUSINESS_SOCIAL_LINKS = 8;

interface SupportNumberItem {
  label: string;
  number: string;
}

interface SpaceShopFormData {
  shop_name: string;
  shop_id: string;
  shop_type: string;
  categories: string;
  subcategories: string;
  shop_logo_url: string | null;
  shop_banner_url: string | null;
  shopImages: string[];
  establishedYear: string;
  platform_joined_date: string;
  shop_description: string;
  business_email: string;
  business_phone: string;
  alternate_business_phone: string;
  customer_support_numbers: SupportNumberItem[];
  business_social_links: SocialLinkItem[];
  locationType: string;
  country: string;
  state: string;
  city: string;
  shop_pin_code: string;
  fullAddress: string;
  latitude: string;
  longitude: string;
  altitude: string;
  openingTime: string;
  closingTime: string;
  workingDays: string;
  customWorkingDays: string[];
  holidayMode: boolean;
}

interface SavingStatus {
  basic: boolean;
  gallery: boolean;
  business: boolean;
  location: boolean;
  address: boolean;
  hours: boolean;
}

const WEEK_DAYS = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
] as const;

const normalizeSupportNumbers = (
  numbers: unknown,
  legacySingleNumber?: unknown
): SupportNumberItem[] => {
  const normalized: SupportNumberItem[] = [];

  if (Array.isArray(numbers)) {
    numbers.slice(0, MAX_SUPPORT_NUMBERS).forEach((entry) => {
      if (typeof entry === 'string') {
        const num = entry.trim();
        if (num) normalized.push({ label: '', number: num });
        return;
      }
      if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
        const record = entry as Record<string, unknown>;
        const num = typeof record.number === 'string' ? record.number.trim() : '';
        const label = typeof record.label === 'string' ? record.label.trim() : '';
        if (num || label) {
          normalized.push({ label, number: num });
        }
      }
    });
  }

  if (normalized.length === 0 && typeof legacySingleNumber === 'string' && legacySingleNumber.trim()) {
    normalized.push({ label: 'Primary Support', number: legacySingleNumber.trim() });
  }

  return normalized.length > 0 ? normalized : [{ label: '', number: '' }];
};

const formatPlatformJoinedDate = (rawValue: unknown): string => {
  if (!rawValue) return '';
  const text = String(rawValue).trim();
  if (!text) return '';
  const parsed = new Date(text);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const SpaceShopinfo: React.FC = () => {
  const { currentUser, token, setCurrentUserData } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [savingSections, setSavingSections] = useState<SavingStatus>({
    basic: false,
    gallery: false,
    business: false,
    location: false,
    address: false,
    hours: false,
  });
  const [locatingAddress, setLocatingAddress] = useState(false);
  const [shopLogoPreview, setShopLogoPreview] = useState('');
  const [bannerPreview, setBannerPreview] = useState('');
  const [contactErrors, setContactErrors] = useState<Record<string, string>>({});

  const [formData, setFormData] = useState<SpaceShopFormData>({
    shop_name: '',
    shop_id: '',
    shop_type: '',
    categories: '',
    subcategories: '',
    shop_logo_url: null,
    shop_banner_url: null,
    shopImages: [],
    establishedYear: '',
    platform_joined_date: '',
    shop_description: '',
    business_email: '',
    business_phone: '',
    alternate_business_phone: '',
    customer_support_numbers: [{ label: '', number: '' }],
    business_social_links: [{ name: '', url: '' }],
    locationType: 'online_only',
    country: '',
    state: '',
    city: '',
    shop_pin_code: '',
    fullAddress: '',
    latitude: '',
    longitude: '',
    altitude: '',
    openingTime: '',
    closingTime: '',
    workingDays: '',
    customWorkingDays: [],
    holidayMode: false,
  });

  const setField = (field: keyof SpaceShopFormData) => (event: any) => {
    const target = event && event.target ? event.target : event;
    const isCheckbox = target && (target as HTMLInputElement).type === 'checkbox';
    const value = isCheckbox
      ? (target as HTMLInputElement).checked
      : target && target.value !== undefined
        ? target.value
        : target;

    setFormData((prev) => ({ ...prev, [field]: value }));
    if (contactErrors[field]) {
      setContactErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const setRichField = (field: keyof SpaceShopFormData) => (value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const mapShopToForm = useCallback(
    (shop: Record<string, any>) => {
      const storeAddress = shop.store_address || {};
      const operatingHours = shop.operating_hours || {};
      const workingDaysValue = operatingHours.working_days;
      const isCustomWorkingDays = Array.isArray(workingDaysValue);
      const categoriesValues = Array.isArray(shop.categories)
        ? shop.categories.filter(Boolean)
        : [];
      const subcategoriesValues = Array.isArray(shop.subcategories)
        ? shop.subcategories.filter(Boolean)
        : [];

      const translatedWorkingDays = (() => {
        if (isCustomWorkingDays) return 'custom';
        if (workingDaysValue === 'mon_sat') return 'monday_to_saturday';
        if (workingDaysValue === 'mon_sun') return 'all_days';
        return workingDaysValue || '';
      })();

      const resolvedShopName = shop.shop_name || currentUser?.shop_name || '';
      const resolvedShopId = shop.shop_id || currentUser?.shop_id || '';
      const resolvedPinCode = shop.shop_pin_code || storeAddress.shop_pin_code || '';
      const normalizedBusinessLinks = normalizeSocialLinks(
        shop.business_social_links,
        MAX_BUSINESS_SOCIAL_LINKS
      );

      const resolvedJoinedRaw =
        shop.platform_joined_date ||
        shop.createdAt ||
        shop.created_at ||
        currentUser?.platform_joined_date ||
        currentUser?.created_at ||
        currentUser?.createdAt ||
        null;

      setFormData({
        shop_name: resolvedShopName,
        shop_id: String(resolvedShopId || ''),
        shop_type: String(shop.shop_type || currentUser?.shop_type || ''),
        categories: categoriesValues.join(', '),
        subcategories: subcategoriesValues.join(', '),
        shop_logo_url: shop.shop_logo_url || null,
        shop_banner_url: shop.shop_banner_url || null,
        shopImages: Array.isArray(shop.shop_images) ? shop.shop_images.filter(Boolean) : [],
        establishedYear: shop.established_year ? String(shop.established_year) : '',
        platform_joined_date: formatPlatformJoinedDate(resolvedJoinedRaw),
        shop_description: shop.shop_description || '',
        business_email: shop.business_email || '',
        business_phone: shop.business_phone || '',
        alternate_business_phone: shop.alternate_business_phone || '',
        customer_support_numbers: normalizeSupportNumbers(
          shop.customer_support_numbers,
          shop.customer_support_number
        ),
        business_social_links:
          normalizedBusinessLinks.length > 0
            ? normalizedBusinessLinks
            : [{ name: '', url: '' }],
        locationType: shop.location_type || 'online_only',
        country: storeAddress.country || '',
        state: storeAddress.state || '',
        city: storeAddress.city || '',
        shop_pin_code: resolvedPinCode,
        fullAddress: storeAddress.full_address || '',
        latitude:
          storeAddress.latitude !== undefined && storeAddress.latitude !== null
            ? String(storeAddress.latitude)
            : '',
        longitude:
          storeAddress.longitude !== undefined && storeAddress.longitude !== null
            ? String(storeAddress.longitude)
            : '',
        altitude:
          storeAddress.altitude !== undefined && storeAddress.altitude !== null
            ? String(storeAddress.altitude)
            : '',
        openingTime: operatingHours.opening_time || '',
        closingTime: operatingHours.closing_time || '',
        workingDays: translatedWorkingDays,
        customWorkingDays: isCustomWorkingDays
          ? (workingDaysValue as unknown[]).map((d) => String(d || '').toLowerCase())
          : [],
        holidayMode: Boolean(operatingHours.holiday_mode ?? shop.holiday_mode),
      });

      setShopLogoPreview(shop.shop_logo_url || '');
      setBannerPreview(shop.shop_banner_url || '');
    },
    [
      currentUser?.createdAt,
      currentUser?.created_at,
      currentUser?.platform_joined_date,
      currentUser?.shop_id,
      currentUser?.shop_name,
      currentUser?.shop_type,
    ]
  );

  const loadShop = useCallback(
    async (showSuccessToast = false) => {
      if (!token) return;
      setLoading(true);
      try {
        const response = (await apiRequest('/api/shop/me', {
          method: 'GET',
          token,
        })) as { shop?: Record<string, any> };
        if (response?.shop) {
          mapShopToForm(response.shop);
        }
        if (showSuccessToast) {
          toast({ title: 'Refreshed', description: 'Shop data refreshed successfully.' });
        }
      } catch (error) {
        toast({
          title: 'Load Failed',
          description: (error as Error).message,
          variant: 'destructive',
        });
      } finally {
        setLoading(false);
      }
    },
    [mapShopToForm, toast, token]
  );

  useEffect(() => {
    void loadShop(false);
  }, [loadShop]);

  const handleShopImagesError = (message: string) => {
    if (!message) return;
    toast({
      title: 'Invalid gallery image',
      description: message,
      variant: 'destructive',
    });
  };

  const handleShopImagesChange = (nextImages: string | string[] | null) => {
    const normalized = Array.isArray(nextImages)
      ? nextImages.map((item) => String(item || '').trim()).filter(Boolean)
      : [];
    const uniqueImages = [...new Set(normalized)];

    if (uniqueImages.length > MAX_SHOP_GALLERY_IMAGES) {
      toast({
        title: 'Image limit reached',
        description: `You can upload maximum ${MAX_SHOP_GALLERY_IMAGES} gallery images.`,
        variant: 'destructive',
      });
    }

    setFormData((prev) => ({
      ...prev,
      shopImages: uniqueImages.slice(0, MAX_SHOP_GALLERY_IMAGES),
    }));
  };

  const clearShopImages = () => {
    setFormData((prev) => ({ ...prev, shopImages: [] }));
  };

  const removeGalleryImage = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      shopImages: prev.shopImages.filter((_, i) => i !== index),
    }));
  };

  const clearImage = (type: 'logo' | 'banner') => {
    if (type === 'logo') {
      setFormData((prev) => ({ ...prev, shop_logo_url: null }));
      setShopLogoPreview('');
      return;
    }
    setFormData((prev) => ({ ...prev, shop_banner_url: null }));
    setBannerPreview('');
  };

  const handleSupportNumberChange = (
    index: number,
    field: keyof SupportNumberItem,
    value: string
  ) => {
    setFormData((prev) => ({
      ...prev,
      customer_support_numbers: prev.customer_support_numbers.map((entry, idx) =>
        idx === index ? { ...entry, [field]: value } : entry
      ),
    }));
    if (contactErrors[`support_${index}`]) {
      setContactErrors((prev) => {
        const next = { ...prev };
        delete next[`support_${index}`];
        return next;
      });
    }
  };

  const addSupportNumber = () => {
    if (formData.customer_support_numbers.length >= MAX_SUPPORT_NUMBERS) return;
    setFormData((prev) => ({
      ...prev,
      customer_support_numbers: [...prev.customer_support_numbers, { label: '', number: '' }],
    }));
  };

  const removeSupportNumber = (index: number) => {
    setFormData((prev) => {
      const remaining = prev.customer_support_numbers.filter((_, idx) => idx !== index);
      return {
        ...prev,
        customer_support_numbers: remaining.length > 0 ? remaining : [{ label: '', number: '' }],
      };
    });
  };

  const handleUseCurrentLocation = async () => {
    if (loading) return;
    setLocatingAddress(true);
    try {
      const detected = await detectCurrentLocationDetails();
      setFormData((prev) => ({
        ...prev,
        country: detected.country || prev.country,
        state: detected.state || prev.state,
        city: detected.city || prev.city,
        shop_pin_code: detected.postalCode || prev.shop_pin_code,
        fullAddress: detected.displayName || prev.fullAddress,
        latitude: String(detected.latitude),
        longitude: String(detected.longitude),
        altitude: detected.altitude !== null ? String(detected.altitude) : prev.altitude,
      }));
      toast({
        title: 'Location detected',
        description: 'Store address fields updated from your current location.',
      });
    } catch (error) {
      toast({
        title: 'Unable to fetch current location',
        description: formatGeolocationErrorMessage(error),
        variant: 'destructive',
      });
    } finally {
      setLocatingAddress(false);
    }
  };

  const toggleCustomWorkingDay = (day: string) => {
    setFormData((prev) => {
      const exists = prev.customWorkingDays.includes(day);
      return {
        ...prev,
        customWorkingDays: exists
          ? prev.customWorkingDays.filter((item) => item !== day)
          : [...prev.customWorkingDays, day],
      };
    });
  };

  const validateBusinessContacts = (): Record<string, string> => {
    const errors: Record<string, string> = {
      ...validateSocialLinks(formData.business_social_links, 'businessSocialLink'),
    };

    const trimmedEmail = formData.business_email.trim();
    if (trimmedEmail && !isValidEmailAddress(trimmedEmail)) {
      errors.business_email = 'Please enter a valid business email address.';
    }

    const trimmedPhone = formData.business_phone.trim();
    if (trimmedPhone && !isValidPhoneNumber(trimmedPhone)) {
      errors.business_phone = 'Please enter a valid business phone number (at least 10 digits).';
    }

    const trimmedAltPhone = formData.alternate_business_phone.trim();
    if (trimmedAltPhone && !isValidPhoneNumber(trimmedAltPhone)) {
      errors.alternate_business_phone =
        'Please enter a valid alternate business contact number (at least 10 digits).';
    }

    formData.customer_support_numbers.forEach((entry, idx) => {
      const num = entry.number.trim();
      const label = entry.label.trim();
      if (label && !num) {
        errors[`support_${idx}`] = 'Please provide a phone number or remove this entry.';
      } else if (num && !isValidPhoneNumber(num)) {
        errors[`support_${idx}`] = 'Please enter a valid support phone number (at least 10 digits).';
      }
    });

    return errors;
  };

  const buildSectionPayload = (section: keyof SavingStatus): Record<string, unknown> => {
    if (section === 'basic') {
      return {
        shop_name: formData.shop_name.trim(),
        shop_description: formData.shop_description,
        established_year: formData.establishedYear ? Number(formData.establishedYear) : undefined,
        subcategories: formData.subcategories
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean),
      };
    }

    if (section === 'gallery') {
      return {
        shop_logo_url: formData.shop_logo_url,
        shop_banner_url: formData.shop_banner_url,
        shop_images: formData.shopImages,
      };
    }

    if (section === 'business') {
      const cleanedSupportNumbers = formData.customer_support_numbers
        .map((entry) => ({
          ...(entry.label.trim() ? { label: entry.label.trim() } : {}),
          number: entry.number.trim(),
        }))
        .filter((entry) => Boolean(entry.number));

      return {
        business_email: formData.business_email.trim(),
        business_phone: formData.business_phone.trim(),
        alternate_business_phone: formData.alternate_business_phone.trim(),
        customer_support_numbers: cleanedSupportNumbers,
        business_social_links: sanitizeSocialLinksPayload(formData.business_social_links),
      };
    }

    if (section === 'location') {
      return {
        location_type: formData.locationType,
      };
    }

    if (section === 'address') {
      return {
        store_address: {
          country: formData.country.trim(),
          state: formData.state.trim(),
          city: formData.city.trim(),
          shop_pin_code: formData.shop_pin_code.trim(),
          full_address: formData.fullAddress.trim(),
          latitude:
            formData.latitude !== '' && !Number.isNaN(Number(formData.latitude))
              ? Number(formData.latitude)
              : undefined,
          longitude:
            formData.longitude !== '' && !Number.isNaN(Number(formData.longitude))
              ? Number(formData.longitude)
              : undefined,
          altitude:
            formData.altitude !== '' && !Number.isNaN(Number(formData.altitude))
              ? Number(formData.altitude)
              : undefined,
        },
      };
    }

    const translateWorkingDaysToServer = () => {
      if (formData.workingDays === 'custom') return formData.customWorkingDays;
      if (formData.workingDays === 'monday_to_saturday') return 'mon_sat';
      if (formData.workingDays === 'all_days') return 'mon_sun';
      if (formData.workingDays === 'monday_to_friday') {
        return ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
      }
      return formData.workingDays || undefined;
    };

    return {
      operating_hours: {
        opening_time: formData.openingTime,
        closing_time: formData.closingTime,
        working_days: translateWorkingDaysToServer(),
        holiday_mode: formData.holidayMode,
      },
    };
  };

  const handleSaveSection = async (section: keyof SavingStatus) => {
    if (!token) return;

    if (section === 'basic' && !formData.shop_name.trim()) {
      toast({
        title: 'Space Name Required',
        description: 'Please enter your Shop / Space Name.',
        variant: 'destructive',
      });
      return;
    }

    if (section === 'business') {
      const errors = validateBusinessContacts();
      if (Object.keys(errors).length > 0) {
        setContactErrors(errors);
        toast({
          title: 'Validation Failed',
          description: 'Please fix the highlighted business contact fields.',
          variant: 'destructive',
        });
        return;
      }
    }

    if (
      section === 'hours' &&
      formData.workingDays === 'custom' &&
      formData.customWorkingDays.length === 0
    ) {
      toast({
        title: 'Working days required',
        description: 'Please select at least one weekday for custom schedule.',
        variant: 'destructive',
      });
      return;
    }

    setSavingSections((prev) => ({ ...prev, [section]: true }));
    try {
      const response = (await apiRequest('/api/shop/me', {
        method: 'PUT',
        token,
        body: buildSectionPayload(section),
      })) as { shop: Record<string, any> };

      const updatedShop = response.shop;
      mapShopToForm(updatedShop);

      setCurrentUserData({
        ...currentUser,
        shop_id: updatedShop.shop_id,
        shop_name: updatedShop.shop_name,
        shop_type: updatedShop.shop_type,
        platform_joined_date: updatedShop.platform_joined_date ?? currentUser?.platform_joined_date,
        shop_logo_url: updatedShop.shop_logo_url,
        shop_banner_url: updatedShop.shop_banner_url,
        categories: updatedShop.categories,
        subcategories: updatedShop.subcategories,
        business_info: {
          ...(currentUser?.business_info || {}),
          business_name: updatedShop.shop_name,
          description: updatedShop.shop_description,
          business_email: updatedShop.business_email,
          business_phone: updatedShop.business_phone,
        },
      });

      const sectionMessages: Record<keyof SavingStatus, string> = {
        basic: 'Basic Information updated successfully.',
        gallery: 'Shop Gallery (Logo, Banner & Images) updated successfully.',
        business: 'Business Contact updated successfully.',
        location: 'Location Type updated successfully.',
        address: 'Store Address updated successfully.',
        hours: 'Operating Hours updated successfully.',
      };

      toast({ title: 'Saved', description: sectionMessages[section] });
    } catch (error) {
      toast({
        title: 'Save Failed',
        description: (error as Error).message,
        variant: 'destructive',
      });
    } finally {
      setSavingSections((prev) => ({ ...prev, [section]: false }));
    }
  };

  const shopImagesCount = formData.shopImages.length;
  const remainingShopImageSlots = Math.max(MAX_SHOP_GALLERY_IMAGES - shopImagesCount, 0);

  return (
    <>
      <Helmet>
        <title>Space / Shop Information - OpenedTrade Seller Hub</title>
      </Helmet>

      <div className="mx-auto w-full max-w-7xl space-y-6 pb-8">
        <PageHeader
          title="Shop / Space Information"
          subtitle="Manage your storefront identity, media gallery, business contact channels, store location, and operating hours."
          variant="simple"
          onRefresh={() => void loadShop(true)}
          isRefreshing={loading}
        />

        {/* Basic Information (Logo & Banner moved to Shop Gallery) */}
        <div className="space-y-5 rounded-3xl border border-slate-200/80 bg-white/95 p-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                <Store className="h-5 w-5 text-amber-500" aria-hidden="true" />
                Basic Information
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Public-facing storefront identity and offering details (distinct from your personal profile).
              </p>
            </div>
            {formData.shop_type && (
              <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-800">
                Type: {formData.shop_type.replace(/_/g, ' ')}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FormInput
              label="Space / Shop Name"
              placeholder="Urban Trend Store"
              value={formData.shop_name}
              onChange={setField('shop_name')}
              disabled={loading}
            />
            <FormInput
              label="Shop ID"
              value={formData.shop_id || String(currentUser?.shop_id || '')}
              disabled
            />
            <CalendarSelect
              mode="year"
              label="Established Year"
              placeholder="e.g. 2021"
              minYear={1800}
              maxYear={new Date().getFullYear()}
              value={formData.establishedYear}
              onChange={(nextYear) =>
                setFormData((prev) => ({ ...prev, establishedYear: nextYear }))
              }
              disabled={loading}
            />
            <FormInput
              label="Platform Joined Date"
              value={formData.platform_joined_date || '—'}
              disabled
            />
            <FormInput
              label="Registered Categories"
              value={formData.categories}
              disabled
            />
            <FormInput
              label="Subcategories (comma separated)"
              value={formData.subcategories}
              onChange={setField('subcategories')}
              disabled={loading}
            />
          </div>

          <RichTextEditor
            label="Shop Description"
            value={formData.shop_description}
            onChange={setRichField('shop_description')}
          />

          <div className="flex justify-end">
            <Button
              type="button"
              onClick={() => handleSaveSection('basic')}
              disabled={loading || savingSections.basic}
              className="rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-5 font-bold text-slate-950 shadow-sm hover:brightness-105"
            >
              {savingSections.basic ? 'Saving...' : 'Save Basic Information'}
            </Button>
          </div>
        </div>

        {/* Shop Gallery (Shop Logo + Cover Banner + Gallery Images) */}
        <div className="space-y-6 rounded-3xl border border-slate-200/80 bg-white/95 p-6 shadow-sm">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <ImageIcon className="h-5 w-5 text-amber-500" aria-hidden="true" />
              Shop Gallery
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Upload your Shop Logo, Cover Banner, and up to {MAX_SHOP_GALLERY_IMAGES} storefront gallery images.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <FileUploadField
              label="Shop Logo"
              accept="image/*"
              maxBytes={MAX_SHOP_IMAGE_BYTES}
              uploadFolder="openedtrade/shops/logos"
              onChange={(uploadedUrl) => {
                const nextImage = Array.isArray(uploadedUrl) ? uploadedUrl[0] : uploadedUrl;
                setFormData((prev) => ({
                  ...prev,
                  shop_logo_url: (nextImage as string) || null,
                }));
                setShopLogoPreview((nextImage as string) || '');
              }}
              disabled={loading}
              helperText="Recommended square logo under 5MB"
              onRemove={() => clearImage('logo')}
              removeLabel="Remove Logo"
              previewUrl={shopLogoPreview || formData.shop_logo_url || undefined}
              previewAlt="Shop logo"
              previewClassName="h-20 w-20 rounded-xl object-cover"
            />

            <FileUploadField
              label="Cover Banner"
              accept="image/*"
              maxBytes={MAX_SHOP_IMAGE_BYTES}
              uploadFolder="openedtrade/shops/banners"
              onChange={(uploadedUrl) => {
                const nextImage = Array.isArray(uploadedUrl) ? uploadedUrl[0] : uploadedUrl;
                setFormData((prev) => ({
                  ...prev,
                  shop_banner_url: (nextImage as string) || null,
                }));
                setBannerPreview((nextImage as string) || '');
              }}
              disabled={loading}
              helperText="Wide banner image under 5MB"
              onRemove={() => clearImage('banner')}
              removeLabel="Remove Banner"
              previewUrl={bannerPreview || formData.shop_banner_url || undefined}
              previewAlt="Shop cover banner"
              previewClassName="h-20 w-40 rounded-xl object-cover"
            />
          </div>

          <FileUploadField
            label="Gallery Images"
            multiple
            accept="image/*"
            maxBytes={MAX_SHOP_IMAGE_BYTES}
            uploadFolder="openedtrade/shops/gallery"
            value={formData.shopImages}
            onChange={handleShopImagesChange}
            onError={handleShopImagesError}
            disabled={loading}
            helperText={`Remaining slots: ${remainingShopImageSlots}`}
            onRemove={clearShopImages}
            removeLabel="Clear Gallery"
          />

          {formData.shopImages.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-slate-700">Uploaded Gallery Images</h3>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
                {formData.shopImages.map((image, index) => (
                  <div
                    key={`${image}-${index}`}
                    className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                  >
                    <img
                      src={buildCloudinaryUrl(image, { width: 480 })}
                      alt={`Gallery image ${index + 1}`}
                      loading="lazy"
                      decoding="async"
                      className="h-32 w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <button
                      type="button"
                      onClick={() => removeGalleryImage(index)}
                      className="absolute right-2 top-2 rounded-full bg-slate-950/80 p-1.5 text-white opacity-0 transition-opacity group-hover:opacity-100"
                      aria-label={`Remove gallery image ${index + 1}`}
                      title="Remove image"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <Button
              type="button"
              onClick={() => handleSaveSection('gallery')}
              disabled={loading || savingSections.gallery}
              className="rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-5 font-bold text-slate-950 shadow-sm hover:brightness-105"
            >
              {savingSections.gallery ? 'Saving...' : 'Save Shop Gallery'}
            </Button>
          </div>
        </div>

        {/* Business Contact */}
        <div className="space-y-6 rounded-3xl border border-slate-200/80 bg-white/95 p-6 shadow-sm">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <Phone className="h-5 w-5 text-amber-500" aria-hidden="true" />
              Business Contact
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Public customer-facing business contact channels and social links (distinct from your personal registration contacts).
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <FormInput
                label="Business Email"
                type="email"
                placeholder="support@yourstore.com"
                value={formData.business_email}
                onChange={setField('business_email')}
                disabled={loading || savingSections.business}
              />
              {contactErrors.business_email && (
                <p className="mt-1 flex items-center gap-1 text-xs text-rose-600" role="alert">
                  <AlertCircle className="h-3 w-3" aria-hidden="true" />
                  {contactErrors.business_email}
                </p>
              )}
            </div>

            <div>
              <FormInput
                label="Business Phone Number"
                type="tel"
                placeholder="+91 98765 43210"
                value={formData.business_phone}
                onChange={setField('business_phone')}
                disabled={loading || savingSections.business}
              />
              {contactErrors.business_phone && (
                <p className="mt-1 flex items-center gap-1 text-xs text-rose-600" role="alert">
                  <AlertCircle className="h-3 w-3" aria-hidden="true" />
                  {contactErrors.business_phone}
                </p>
              )}
            </div>

            <div>
              <FormInput
                label="Alternate Business Contact No."
                type="tel"
                placeholder="+91 98765 43211"
                value={formData.alternate_business_phone}
                onChange={setField('alternate_business_phone')}
                disabled={loading || savingSections.business}
              />
              {contactErrors.alternate_business_phone && (
                <p className="mt-1 flex items-center gap-1 text-xs text-rose-600" role="alert">
                  <AlertCircle className="h-3 w-3" aria-hidden="true" />
                  {contactErrors.alternate_business_phone}
                </p>
              )}
            </div>
          </div>

          {/* Customer Support Numbers (Multi-entry) */}
          <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <label className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                  <Headphones className="h-4 w-4 text-amber-500" aria-hidden="true" />
                  Customer Support Numbers
                </label>
                <p className="text-xs text-slate-500">
                  Add one or more helpline numbers (e.g. Orders Desk, Returns Support, Booking Helpdesk).
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addSupportNumber}
                disabled={
                  formData.customer_support_numbers.length >= MAX_SUPPORT_NUMBERS ||
                  loading ||
                  savingSections.business
                }
                className="gap-1.5 rounded-xl"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add Support Number ({formData.customer_support_numbers.length}/{MAX_SUPPORT_NUMBERS})
              </Button>
            </div>

            <div className="space-y-2.5">
              {formData.customer_support_numbers.map((entry, index) => (
                <div key={index} className="space-y-1">
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <div className="sm:w-1/3">
                      <FormInput
                        placeholder="Desk / Label (e.g. Orders Desk)"
                        value={entry.label}
                        onChange={(e) => handleSupportNumberChange(index, 'label', e.target.value)}
                        disabled={loading || savingSections.business}
                        aria-label={`Support label ${index + 1}`}
                      />
                    </div>
                    <div className="flex flex-1 gap-2">
                      <div className="flex-1">
                        <FormInput
                          type="tel"
                          placeholder="+91 1800 123 4567"
                          value={entry.number}
                          onChange={(e) =>
                            handleSupportNumberChange(index, 'number', e.target.value)
                          }
                          disabled={loading || savingSections.business}
                          aria-label={`Support phone number ${index + 1}`}
                        />
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => removeSupportNumber(index)}
                        disabled={loading || savingSections.business}
                        aria-label={`Remove support number ${index + 1}`}
                        className="h-10 shrink-0 rounded-xl px-3 text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                  {contactErrors[`support_${index}`] && (
                    <p className="flex items-center gap-1 text-xs text-rose-600" role="alert">
                      <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      {contactErrors[`support_${index}`]}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>

          <SocialLinksEditor
            label="Business Social Media Links"
            helperText="Official storefront social pages shown to buyers."
            links={formData.business_social_links}
            maxLinks={MAX_BUSINESS_SOCIAL_LINKS}
            disabled={loading || savingSections.business}
            errors={contactErrors}
            errorPrefix="businessSocialLink"
            platformPlaceholder="Platform (e.g. Instagram, YouTube)"
            onChange={(nextLinks) => {
              setFormData((prev) => ({ ...prev, business_social_links: nextLinks }));
              setContactErrors((prev) => {
                const next = { ...prev };
                Object.keys(next).forEach((key) => {
                  if (key.startsWith('businessSocialLink_')) delete next[key];
                });
                return next;
              });
            }}
          />

          <div className="flex justify-end">
            <Button
              type="button"
              onClick={() => handleSaveSection('business')}
              disabled={loading || savingSections.business}
              className="rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-5 font-bold text-slate-950 shadow-sm hover:brightness-105"
            >
              {savingSections.business ? 'Saving...' : 'Save Business Contact'}
            </Button>
          </div>
        </div>

        {/* Location & Address */}
        <div className="space-y-6 rounded-3xl border border-slate-200/80 bg-white/95 p-6 shadow-sm">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <MapPin className="h-5 w-5 text-amber-500" aria-hidden="true" />
              Location &amp; Address
            </h2>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <FormSelect
                label="Location Type"
                value={formData.locationType}
                onChange={setField('locationType')}
                disabled={loading}
                options={[
                  { value: 'online_only', label: 'Online Only' },
                  { value: 'physical_store', label: 'Physical Store' },
                  { value: 'both', label: 'Both Online and Physical' },
                ]}
              />
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleSaveSection('location')}
              disabled={loading || savingSections.location}
              className="rounded-xl"
            >
              {savingSections.location ? 'Saving...' : 'Save Location Type'}
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FormInput
              label="Country"
              value={formData.country}
              onChange={setField('country')}
              disabled={loading}
            />
            <FormInput
              label="State"
              value={formData.state}
              onChange={setField('state')}
              disabled={loading}
            />
            <FormInput
              label="City"
              value={formData.city}
              onChange={setField('city')}
              disabled={loading}
            />
            <FormInput
              label="Pincode"
              value={formData.shop_pin_code}
              onChange={setField('shop_pin_code')}
              disabled={loading}
            />
            <FormInput
              label="Latitude"
              value={formData.latitude}
              onChange={setField('latitude')}
              disabled={loading}
            />
            <FormInput
              label="Longitude"
              value={formData.longitude}
              onChange={setField('longitude')}
              disabled={loading}
            />
            <FormInput
              label="Altitude"
              value={formData.altitude}
              onChange={setField('altitude')}
              disabled={loading}
            />
          </div>
          <FormInput
            label="Full Address"
            value={formData.fullAddress}
            onChange={setField('fullAddress')}
            disabled={loading}
          />
          <div className="flex flex-wrap justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={handleUseCurrentLocation}
              disabled={loading || locatingAddress}
              className="gap-2 rounded-xl"
            >
              <MapPin className="h-4 w-4 text-amber-500" aria-hidden="true" />
              {locatingAddress ? 'Detecting...' : 'Use Current Location'}
            </Button>
            <Button
              type="button"
              onClick={() => handleSaveSection('address')}
              disabled={loading || savingSections.address}
              className="rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-5 font-bold text-slate-950 shadow-sm hover:brightness-105"
            >
              {savingSections.address ? 'Saving...' : 'Save Address'}
            </Button>
          </div>
        </div>

        {/* Operating Hours */}
        <div className="space-y-6 rounded-3xl border border-slate-200/80 bg-white/95 p-6 shadow-sm">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <Clock className="h-5 w-5 text-amber-500" aria-hidden="true" />
              Operating Hours
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FormInput
              label="Opening Time"
              type="time"
              value={formData.openingTime}
              onChange={setField('openingTime')}
              disabled={loading}
            />
            <FormInput
              label="Closing Time"
              type="time"
              value={formData.closingTime}
              onChange={setField('closingTime')}
              disabled={loading}
            />
          </div>
          <FormSelect
            label="Working Days"
            value={formData.workingDays}
            onChange={setField('workingDays')}
            disabled={loading}
            options={[
              { value: 'monday_to_friday', label: 'Monday to Friday' },
              { value: 'monday_to_saturday', label: 'Monday to Saturday' },
              { value: 'all_days', label: 'All Days' },
              { value: 'custom', label: 'Custom' },
            ]}
          />
          {formData.workingDays === 'custom' && (
            <div className="flex flex-wrap gap-2">
              {WEEK_DAYS.map((day) => {
                const isSelected = formData.customWorkingDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleCustomWorkingDay(day)}
                    className={cn(
                      'rounded-xl border px-3 py-1.5 text-sm font-semibold transition-colors',
                      isSelected
                        ? 'border-amber-500 bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-slate-950 shadow-sm'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-amber-300 hover:bg-amber-50'
                    )}
                  >
                    {day.charAt(0).toUpperCase() + day.slice(1)}
                  </button>
                );
              })}
            </div>
          )}
          <label className="inline-flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={formData.holidayMode}
              onChange={setField('holidayMode')}
              className="h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
            />
            Holiday mode enabled
          </label>
          <div className="flex justify-end">
            <Button
              type="button"
              onClick={() => handleSaveSection('hours')}
              disabled={loading || savingSections.hours}
              className="rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-5 font-bold text-slate-950 shadow-sm hover:brightness-105"
            >
              {savingSections.hours ? 'Saving...' : 'Save Operating Hours'}
            </Button>
          </div>
        </div>
      </div>
    </>
  );
};

export default SpaceShopinfo;
