import React, { useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { FormInput } from '@/components/ui/form-input';
import { FormSelect } from '@/components/ui/form-select';
import { Button } from '@/components/ui/button';
import { RichTextEditor } from '@/components/ui/rich-text-editor';
import { FileUploadField } from '@/components/ui/file-upload-field';
import { useAuth } from '@/contexts/AuthContext';
import { apiRequest } from '@/services/apiClient';
import { useToast } from '@/components/ui/use-toast';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Store,
  Image as ImageIcon,
  Mail,
  Phone,
  MapPin,
  Clock,
  Building2,
  RefreshCw,
  Info
} from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';

interface SpaceShopFormData {
  shop_name: string;
  spaceName?: string;
  shop_id: string;
  shopId?: string;
  spaceType: string;
  categories: string;
  subcategories: string;
  shop_logo_url: string | null;
  shopLogo?: string | null;
  shop_banner_url: string | null;
  coverBannerImage?: string | null;
  shopImages: string[];
  establishedYear: string;
  shop_description: string;
  shopDescription?: string;
  businessEmail: string;
  businessPhone: string;
  customerSupportNumber: string;
  locationType: string;
  country: string;
  state: string;
  city: string;
  shop_pin_code: string;
  pincode?: string;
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

const SpaceShopinfo: React.FC = () => {
  const MAX_SHOP_GALLERY_IMAGES = 12;
  const MAX_SHOP_IMAGE_BYTES = 5 * 1024 * 1024;

  const { currentUser, token, setCurrentUserData } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [savingSections, setSavingSections] = useState<SavingStatus>({
    basic: false,
    gallery: false,
    business: false,
    location: false,
    address: false,
    hours: false
  });
  const [locatingAddress, setLocatingAddress] = useState(false);
  const [shopLogoPreview, setShopLogoPreview] = useState('');
  const [bannerPreview, setBannerPreview] = useState('');
  const [formData, setFormData] = useState<SpaceShopFormData>({
    shop_name: '',
    spaceName: '',
    shop_id: '',
    shopId: '',
    spaceType: '',
    categories: '',
    subcategories: '',
    shop_logo_url: null,
    shopLogo: null,
    shop_banner_url: null,
    coverBannerImage: null,
    shopImages: [],
    establishedYear: '',
    shop_description: '',
    shopDescription: '',
    businessEmail: '',
    businessPhone: '',
    customerSupportNumber: '',
    locationType: 'online_only',
    country: '',
    state: '',
    city: '',
    shop_pin_code: '',
    pincode: '',
    fullAddress: '',
    latitude: '',
    longitude: '',
    altitude: '',
    openingTime: '',
    closingTime: '',
    workingDays: '',
    customWorkingDays: [],
    holidayMode: false
  });

  const weekDays = [
    'monday',
    'tuesday',
    'wednesday',
    'thursday',
    'friday',
    'saturday',
    'sunday'
  ];

  const setField = (field: keyof SpaceShopFormData) => (event: any) => {
    const target = event && event.target ? event.target : event;
    const isCheckbox = (target && (target as HTMLInputElement).type) === 'checkbox';
    const value = isCheckbox ? (target as HTMLInputElement).checked : (target && target.value !== undefined ? target.value : target);
    setFormData((prev) => {
      const next: SpaceShopFormData = { ...prev, [field]: value };
      if (field === 'spaceName') next.shop_name = value as string;
      if (field === 'shop_name') next.spaceName = value as string;
      if (field === 'pincode') next.shop_pin_code = value as string;
      if (field === 'shop_pin_code') next.pincode = value as string;
      if (field === 'shopDescription') next.shop_description = value as string;
      if (field === 'shop_description') next.shopDescription = value as string;
      return next;
    });
  };

  const setRichField = (field: keyof SpaceShopFormData) => (value: string) => {
    setFormData((prev) => {
      const next: SpaceShopFormData = { ...prev, [field]: value };
      if (field === 'spaceName') next.shop_name = value;
      if (field === 'shop_name') next.spaceName = value;
      if (field === 'pincode') next.shop_pin_code = value;
      if (field === 'shop_pin_code') next.pincode = value;
      if (field === 'shopDescription') next.shop_description = value;
      if (field === 'shop_description') next.shopDescription = value;
      return next;
    });
  };

  const handleShopImagesError = (message: string) => {
    if (!message) return;
    toast({
      title: 'Invalid gallery image',
      description: message,
      variant: 'destructive'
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
        variant: 'destructive'
      });
    }

    setFormData((prev) => ({
      ...prev,
      shopImages: uniqueImages.slice(0, MAX_SHOP_GALLERY_IMAGES)
    }));
  };

  const clearShopImages = () => {
    setFormData((prev) => ({ ...prev, shopImages: [] }));
  };

  const removeGalleryImage = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      shopImages: prev.shopImages.filter((_, i) => i !== index)
    }));
  };

  const mapShopToForm = (shop: any) => {
    const workingDaysValue = shop.operatingHours?.workingDays;
    const isCustomWorkingDays = Array.isArray(workingDaysValue);
    const categoryValues = Array.isArray(shop.categories)
      ? shop.categories.filter(Boolean)
      : shop.categories
      ? [shop.categories]
      : [];
    const subcategoryValues = Array.isArray(shop.subcategories)
      ? shop.subcategories.filter(Boolean)
      : shop.subcategories
      ? [shop.subcategories]
      : [];

    // Translate server workingDays enum/array to UI-friendly values
    const translatedWorkingDays = (() => {
      if (isCustomWorkingDays) return 'custom';
      if (workingDaysValue === 'mon_sat') return 'monday_to_saturday';
      if (workingDaysValue === 'mon_sun') return 'all_days';
      return workingDaysValue || '';
    })();

    const resolvedShopName = shop.shop_name ?? currentUser?.shop_name ?? shop.spaceName ?? '';
    const resolvedShopId = shop.shop_id || currentUser?.shop_id || shop.shopId || '';
    const resolvedShopDesc = shop.shop_description || shop.shopDescription || '';
    const resolvedPinCode = shop.shop_pin_code || shop.storeAddress?.shop_pin_code || shop.storeAddress?.pincode || '';

    setFormData({
      shop_name: resolvedShopName,
      spaceName: resolvedShopName,
      shop_id: resolvedShopId,
      shopId: resolvedShopId,
      spaceType: shop.shop_type || shop.space_type || currentUser?.shop_type || '',
      categories: categoryValues.join(', '),
      subcategories: subcategoryValues.join(', '),
      shop_logo_url: shop.shop_logo_url ?? null,
      shopLogo: shop.shop_logo_url ?? null,
      shop_banner_url: shop.shop_banner_url ?? null,
      coverBannerImage: shop.shop_banner_url ?? null,
      shopImages: Array.isArray(shop.shop_images) ? shop.shop_images.filter(Boolean) : [],
      establishedYear: shop.established_year || '',
      shop_description: resolvedShopDesc,
      shopDescription: resolvedShopDesc,
      businessEmail: shop.business_email || '',
      businessPhone: shop.business_phone || '',
      customerSupportNumber: shop.customer_support_number || '',
      locationType: shop.location_type || 'online_only',
      country: shop.storeAddress?.country || '',
      state: shop.storeAddress?.state || '',
      city: shop.storeAddress?.city || '',
      shop_pin_code: resolvedPinCode,
      pincode: resolvedPinCode,
      fullAddress: shop.storeAddress?.fullAddress || '',
      latitude:
        shop.storeAddress?.latitude !== undefined && shop.storeAddress?.latitude !== null
          ? String(shop.storeAddress.latitude)
          : '',
      longitude:
        shop.storeAddress?.longitude !== undefined && shop.storeAddress?.longitude !== null
          ? String(shop.storeAddress.longitude)
          : '',
      altitude:
        shop.storeAddress?.altitude !== undefined && shop.storeAddress?.altitude !== null
          ? String(shop.storeAddress.altitude)
          : '',
      openingTime: shop.operatingHours?.openingTime || '',
      closingTime: shop.operatingHours?.closingTime || '',
      workingDays: translatedWorkingDays,
      customWorkingDays: isCustomWorkingDays
        ? (workingDaysValue as any[]).map((d) => String(d || '').toLowerCase())
        : [],
      holidayMode: !!(shop.operatingHours?.holidayMode ?? shop.holidayMode)
    });

    setShopLogoPreview(shop.shopLogo || '');
    setBannerPreview(shop.coverBannerImage || '');
  };

  const clearImage = (type: 'logo' | 'banner') => {
    if (type === 'logo') {
      setFormData((prev) => ({ ...prev, shop_logo_url: null, shopLogo: null }));
      setShopLogoPreview('');
      return;
    }

    setFormData((prev) => ({ ...prev, shop_banner_url: null, coverBannerImage: null }));
    setBannerPreview('');
  };

  const getCurrentPosition = async (): Promise<any> => {
    if (!navigator.geolocation) {
      throw new Error('Geolocation is not supported in this browser.');
    }

    const attempt = (options: PositionOptions) =>
      new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, options);
      });

    try {
      return await attempt({
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 0
      });
    } catch (error) {
      const geolocationError = error as { code?: number };
      if (geolocationError?.code === 2 || geolocationError?.code === 3) {
        return attempt({
          enableHighAccuracy: false,
          timeout: 20000,
          maximumAge: 120000
        });
      }

      throw error;
    }
  };

  const reverseGeocode = async (latitude: number, longitude: number) => {
    const readPostalCode = (source: any = {}) =>
      source.postcode || source.postalCode || source.zip || source.zipcode || '';

    const providers = [
      {
        url: `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`,
        map: (payload: any) => ({
          displayName: payload?.display_name || '',
          address: {
            country: payload?.address?.country || '',
            state: payload?.address?.state || payload?.address?.region || '',
            city:
              payload?.address?.city ||
              payload?.address?.town ||
              payload?.address?.village ||
              payload?.address?.county ||
              '',
            postcode: readPostalCode(payload?.address)
          }
        })
      },
      {
        url: `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`,
        map: (payload: any) => ({
          displayName:
            payload?.localityInfo?.informative
              ?.map((entry: any) => entry?.name)
              .filter(Boolean)
              .join(', ') || '',
          address: {
            country: payload?.countryName || '',
            state: payload?.principalSubdivision || '',
            city: payload?.city || payload?.locality || '',
            postcode: readPostalCode(payload)
          }
        })
      }
    ];

    for (const provider of providers) {
      try {
        const response = await fetch(provider.url, {
          headers: { Accept: 'application/json' }
        });

        if (!response.ok) {
          continue;
        }

        const payload = await response.json();
        const mapped = provider.map(payload);
        if (mapped.displayName || mapped.address.country || mapped.address.city) {
          return mapped;
        }
      } catch {
        // try next provider
      }
    }

    throw new Error('Failed to fetch address from location.');
  };

  const fetchAltitudeFromElevationApi = async (latitude: number, longitude: number): Promise<number | null> => {
    const response = await fetch(`https://api.opentopodata.org/v1/srtm90m?locations=${latitude},${longitude}`, {
      headers: { Accept: 'application/json' }
    });

    if (!response.ok) {
      throw new Error('Elevation service unavailable');
    }

    const payload = await response.json();
    const meters = payload?.results?.[0]?.elevation;
    return Number.isFinite(meters) ? meters : null;
  };

  const handleUseCurrentLocation = async () => {
    if (loading) return;

    setLocatingAddress(true);
    try {
      const position = await getCurrentPosition();
      const latitude = position.coords.latitude;
      const longitude = position.coords.longitude;
      let altitude = position.coords.altitude;

      if (!Number.isFinite(altitude)) {
        try {
          altitude = await fetchAltitudeFromElevationApi(latitude, longitude);
        } catch {
          altitude = null;
        }
      }

      setFormData((prev) => ({
        ...prev,
        latitude: Number.isFinite(latitude) ? String(latitude) : prev.latitude,
        longitude: Number.isFinite(longitude) ? String(longitude) : prev.longitude,
        altitude: Number.isFinite(altitude) ? String(altitude) : prev.altitude,
        fullAddress: `${latitude}, ${longitude}${Number.isFinite(altitude) ? `, ${altitude}` : ''}`
      }));

      let data = null;
      try {
        data = await reverseGeocode(latitude, longitude);
      } catch {
        data = null;
      }

      const address: any = data?.address || {};

      setFormData((prev) => ({
        ...prev,
        country: address.country || prev.country,
        state: address.state || prev.state,
        city: address.city || prev.city,
        pincode: address.postcode || prev.pincode,
        fullAddress: data?.displayName || prev.fullAddress
      }));

      toast({
        title: 'Location detected',
        description: 'Store address fields updated from your current location.'
      });
    } catch (error) {
      let description = (error as GeolocationPositionError & Error).message;
      if ((error as GeolocationPositionError).code === 1) {
        description = 'Location permission denied. Please allow location access and try again.';
      } else if ((error as GeolocationPositionError).code === 2) {
        description = 'Location unavailable. Please check GPS/network and try again.';
      } else if ((error as GeolocationPositionError).code === 3) {
        description = 'Location request timed out. Please try again.';
      }

      toast({
        title: 'Unable to fetch current location',
        description,
        variant: 'destructive'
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
          : [...prev.customWorkingDays, day]
      };
    });
  };

  useEffect(() => {
    if (!token) return;

    const loadShop = async () => {
      setLoading(true);
      try {
        const response = await apiRequest('/api/shop/me', {
          method: 'GET',
          token
        });

        mapShopToForm(response.shop);
      } catch (error) {
        toast({
          title: 'Load Failed',
          description: (error as Error).message,
          variant: 'destructive'
        });
      } finally {
        setLoading(false);
      }
    };

    loadShop();
  }, [token]);

  const buildSectionPayload = (section: string): Record<string, unknown> => {
    if (section === 'basic') {
      const resolvedName = formData.shop_name || formData.spaceName;
      const resolvedDesc = formData.shop_description || formData.shopDescription;
      return {
        shop_name: resolvedName,
        shop_logo_url: formData.shop_logo_url || formData.shopLogo,
        shop_banner_url: formData.shop_banner_url || formData.coverBannerImage,
        shop_description: resolvedDesc,
        established_year: formData.establishedYear ? Number(formData.establishedYear) : undefined,
        subcategories: formData.subcategories
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean)
      };
    }

    if (section === 'business') {
      return {
        business_email: formData.businessEmail,
        business_phone: formData.businessPhone,
        customer_support_number: formData.customerSupportNumber
      };
    }

    if (section === 'gallery') {
      return {
        shop_images: formData.shopImages
      };
    }

    if (section === 'location') {
      return {
        location_type: formData.locationType
      };
    }

    if (section === 'address') {
      const resolvedPin = formData.shop_pin_code || formData.pincode;
      return {
        storeAddress: {
          country: formData.country,
          state: formData.state,
          city: formData.city,
          shop_pin_code: resolvedPin,
          pincode: resolvedPin,
          fullAddress: formData.fullAddress,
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
              : undefined
        }
      };
    }

    const translateWorkingDaysToServer = () => {
      // custom -> send array of selected weekdays
      if (formData.workingDays === 'custom') return formData.customWorkingDays;
      // UI tokens -> server enum
      if (formData.workingDays === 'monday_to_saturday') return 'mon_sat';
      if (formData.workingDays === 'all_days') return 'mon_sun';
      if (formData.workingDays === 'monday_to_friday')
        return ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
      // default: pass through (may be empty string)
      return formData.workingDays || undefined;
    };

    return {
      operatingHours: {
        openingTime: formData.openingTime,
        closingTime: formData.closingTime,
        workingDays: translateWorkingDaysToServer(),
        holidayMode: formData.holidayMode
      }
    };
  };

  const handleSaveSection = async (section: string) => {
    if (!token) return;

    if (section === 'hours' && formData.workingDays === 'custom' && formData.customWorkingDays.length === 0) {
      toast({
        title: 'Working days required',
        description: 'Please select at least one weekday for custom schedule.',
        variant: 'destructive'
      });
      return;
    }

    setSavingSections((prev) => ({ ...prev, [section]: true }));
    try {
      const response = await apiRequest('/api/shop/me', {
        method: 'PUT',
        token,
        body: buildSectionPayload(section)
      });

      mapShopToForm((response as { shop: any }).shop);

      setCurrentUserData({
        ...currentUser,
        shop_id: (response as { shop: any }).shop.shopId,
        spaceName: (response as { shop: any }).shop.spaceName,
        space_type: (response as { shop: any }).shop.spaceType,
        business_info: {
          ...(currentUser?.business_info || {}),
          description: (response as { shop: any }).shop.shopDescription,
          business_email: (response as { shop: any }).shop.businessEmail,
          business_phone: (response as { shop: any }).shop.businessPhone
        }
      });

      toast({
        title: 'Saved',
        description:
          section === 'basic'
            ? 'Basic Information updated successfully.'
            : section === 'business'
            ? 'Business Contact updated successfully.'
            : section === 'gallery'
            ? 'Shop gallery images updated successfully.'
            : section === 'location'
            ? 'Location Type updated successfully.'
            : section === 'address'
            ? 'Store Address updated successfully.'
            : 'Operating Hours updated successfully.'
      });
    } catch (error) {
      toast({
        title: 'Save Failed',
        description: (error as Error).message,
        variant: 'destructive'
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
        <title>Space/Shop Information - Seller Dashboard</title>
      </Helmet>

      <div className="mx-auto w-full max-w-7xl space-y-6 pb-8">
        <PageHeader
          title="Shop / Space Information"
          subtitle="Manage what buyers see: branding, gallery, address, and operating hours."
          variant="simple"
          badgeText="Public storefront details"
          badgeIcon={<Info className="h-3.5 w-3.5" />}
          breadcrumbs={[
            { label: 'Home', href: '/seller' },
            { label: 'Settings', href: '/seller/settings/Profileinfo' },
            { label: 'Shop Info' }
          ]}
          actions={
            <Button
              type="button"
              variant="outline"
              onClick={async () => {
                if (!token) return;
                setLoading(true);
                try {
                  const response = await apiRequest('/api/shop/me', {
                    method: 'GET',
                    token
                  });
                  mapShopToForm((response as { shop: any }).shop);
                  toast({ title: 'Refreshed', description: 'Shop data refreshed successfully.' });
                } catch (error: any) {
                  toast({ title: 'Refresh failed', description: error.message, variant: 'destructive' });
                } finally {
                  setLoading(false);
                }
              }}
              disabled={loading}
              className="gap-2 rounded-xl border-blue-300 bg-blue-500 text-white hover:bg-blue-600 shadow-md"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          }
        />

        {/* Sections */}
        <div className="rounded-3xl border border-slate-200/80 bg-white/95 p-6 shadow-sm">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Basic Information</h2>
            <p className="mt-1 text-sm text-slate-500">Public-facing information shown to buyers.</p>
          </div>


          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormInput label="Shop / Space Name" placeholder="Urban Trend Store" value={formData.shop_name || formData.spaceName} onChange={setField('shop_name')} disabled={loading} />
            <FormInput label="Shop ID" value={formData.shop_id || currentUser?.shop_id || formData.shopId || ''} disabled />
            <div>
              <FileUploadField
                label="Shop Logo"
                accept="image/*"
                maxBytes={MAX_SHOP_IMAGE_BYTES}
                uploadFolder="openedtrade/shops"
                onChange={(uploadedUrl) => {
                  const nextImage = Array.isArray(uploadedUrl) ? uploadedUrl[0] : uploadedUrl;
                  setFormData((prev) => ({ ...prev, shop_logo_url: (nextImage as string) || null, shopLogo: (nextImage as string) || null }));
                  setShopLogoPreview((nextImage as string) || '');
                }}
                disabled={loading}
                helperText="Allowed size: under 5MB"
                onRemove={() => clearImage('logo')}
                removeLabel="Remove Logo"
                previewUrl={shopLogoPreview || formData.shop_logo_url || formData.shopLogo || undefined}
                previewAlt="Shop logo"
                previewClassName="h-16 w-16"
              />
            </div>
            <div>
              <FileUploadField
                label="Cover Banner"
                accept="image/*"
                maxBytes={MAX_SHOP_IMAGE_BYTES}
                uploadFolder="openedtrade/shops"
                onChange={(uploadedUrl) => {
                  const nextImage = Array.isArray(uploadedUrl) ? uploadedUrl[0] : uploadedUrl;
                  setFormData((prev) => ({ ...prev, shop_banner_url: (nextImage as string) || null, coverBannerImage: (nextImage as string) || null }));
                  setBannerPreview((nextImage as string) || '');
                }}
                disabled={loading}
                helperText="Allowed size: under 5MB"
                onRemove={() => clearImage('banner')}
                removeLabel="Remove Banner"
                previewUrl={bannerPreview || formData.shop_banner_url || formData.coverBannerImage || undefined}
                previewAlt="Shop cover banner"
                previewClassName="h-16 w-28"
              />
            </div>
            <FormInput label="Established Year" value={formData.establishedYear} onChange={setField('establishedYear')} disabled={loading} />
            <FormInput label="Subcategories (comma separated)" value={formData.subcategories} onChange={setField('subcategories')} disabled={loading} />
          </div>

          <RichTextEditor label="Shop Description" value={formData.shop_description || formData.shopDescription} onChange={setRichField('shop_description')} />

          <div className="flex justify-end">
            <Button onClick={() => handleSaveSection('basic')} disabled={loading || savingSections.basic} className="rounded-xl bg-slate-900 text-white hover:bg-slate-800">
              {savingSections.basic ? 'Saving...' : 'Save Basic Information'}
            </Button>
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200/80 bg-white/95 p-6 space-y-6 shadow-sm">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Shop Gallery</h2>
            <p className="text-sm text-slate-500">Upload up to {MAX_SHOP_GALLERY_IMAGES} gallery images.</p>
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
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {formData.shopImages.map((image, index) => (
                  <div key={index} className="relative group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <img
                      src={image}
                      alt={`Gallery image ${index + 1}`}
                      className="h-32 w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <button
                      type="button"
                      onClick={() => removeGalleryImage(index)}
                      className="absolute right-2 top-2 rounded-full bg-slate-950/80 p-1.5 text-white opacity-0 transition-opacity group-hover:opacity-100"
                      title="Remove image"
                    >
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
          
          <div className="flex justify-end">
            <Button onClick={() => handleSaveSection('gallery')} disabled={loading || savingSections.gallery} className="rounded-xl bg-slate-900 text-white hover:bg-slate-800">
              {savingSections.gallery ? 'Saving...' : 'Save Gallery'}
            </Button>
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200/80 bg-white/95 p-6 space-y-6 shadow-sm">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Business Contact</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormInput label="Business Email" value={formData.businessEmail} onChange={setField('businessEmail')} disabled={loading} />
            <FormInput label="Business Phone" value={formData.businessPhone} onChange={setField('businessPhone')} disabled={loading} />
            <FormInput label="Customer Support Number" value={formData.customerSupportNumber} onChange={setField('customerSupportNumber')} disabled={loading} />
          </div>
          <div className="flex justify-end">
            <Button onClick={() => handleSaveSection('business')} disabled={loading || savingSections.business} className="rounded-xl bg-slate-900 text-white hover:bg-slate-800">
              {savingSections.business ? 'Saving...' : 'Save Business Contact'}
            </Button>
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200/80 bg-white/95 p-6 space-y-6 shadow-sm">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Location & Address</h2>
          </div>
          <FormSelect
            label="Location Type"
            value={formData.locationType}
            onChange={setField('locationType')}
            disabled={loading}
            options={[
              { value: 'online_only', label: 'Online Only' },
              { value: 'physical_store', label: 'Physical Store' },
              { value: 'both', label: 'Both Online and Physical' }
            ]}
          />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormInput label="Country" value={formData.country} onChange={setField('country')} disabled={loading} />
            <FormInput label="State" value={formData.state} onChange={setField('state')} disabled={loading} />
            <FormInput label="City" value={formData.city} onChange={setField('city')} disabled={loading} />
            <FormInput label="Pincode" value={formData.shop_pin_code || formData.pincode} onChange={setField('shop_pin_code')} disabled={loading} />
            <FormInput label="Latitude" value={formData.latitude} onChange={setField('latitude')} disabled={loading} />
            <FormInput label="Longitude" value={formData.longitude} onChange={setField('longitude')} disabled={loading} />
            <FormInput label="Altitude" value={formData.altitude} onChange={setField('altitude')} disabled={loading} />
          </div>
          <FormInput label="Full Address" value={formData.fullAddress} onChange={setField('fullAddress')} disabled={loading} />
          <div className="flex flex-wrap gap-3 justify-end">
            <Button variant="outline" onClick={handleUseCurrentLocation} disabled={loading || locatingAddress} className="rounded-xl">
              {locatingAddress ? 'Detecting...' : 'Use Current Location'}
            </Button>
            <Button onClick={() => handleSaveSection('address')} disabled={loading || savingSections.address} className="rounded-xl bg-slate-900 text-white hover:bg-slate-800">
              {savingSections.address ? 'Saving...' : 'Save Address'}
            </Button>
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200/80 bg-white/95 p-6 space-y-6 shadow-sm">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Operating Hours</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormInput label="Opening Time" type="time" value={formData.openingTime} onChange={setField('openingTime')} disabled={loading} />
            <FormInput label="Closing Time" type="time" value={formData.closingTime} onChange={setField('closingTime')} disabled={loading} />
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
              { value: 'custom', label: 'Custom' }
            ]}
          />
          {formData.workingDays === 'custom' && (
            <div className="flex flex-wrap gap-2">
              {weekDays.map((day) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => toggleCustomWorkingDay(day)}
                  className={`px-3 py-1.5 rounded-xl border text-sm ${
                    formData.customWorkingDays.includes(day)
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-slate-700 border-slate-200'
                  }`}
                >
                  {day.charAt(0).toUpperCase() + day.slice(1)}
                </button>
              ))}
            </div>
          )}
          <label className="inline-flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={formData.holidayMode}
              onChange={setField('holidayMode')}
              className="h-4 w-4 rounded border-slate-300"
            />
            Holiday mode enabled
          </label>
          <div className="flex justify-end">
            <Button onClick={() => handleSaveSection('hours')} disabled={loading || savingSections.hours} className="rounded-xl bg-slate-900 text-white hover:bg-slate-800">
              {savingSections.hours ? 'Saving...' : 'Save Operating Hours'}
            </Button>
          </div>
        </div>
      </div>
    </>
  );
};

export default SpaceShopinfo;
