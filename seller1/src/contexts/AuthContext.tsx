'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, ReactNode } from 'react';
import { apiRequest, clearApiCache, setUnauthorizedHandler } from '@/services/apiClient';
import { normalizeRequiredCategories, normalizeSubcategories, normalizeTaxonomyValues } from '@/lib/taxonomy';

// ─── Types ────────────────────────────────────────────────────────────────────

type SpaceType = 'goods' | 'services' | 'hybrid_seller';

interface BusinessInfo {
  business_name: string;
  description?: string;
  business_email: string;
  business_phone: string;
}

export interface SellerProfile {
  seller_id?: string | number;
  seller_full_name?: string;
  seller_email?: string;
  seller_phone_number?: string;
  seller_alternate_contact_number?: string;
  seller_short_bio?: string;
  personal_social_links?: Array<{ name: string; url: string }>;
  seller_profile_image?: string | null;
  seller_verification_status?: string;
  seller_account_status?: string;
  seller_date_of_birth?: string;
  seller_gender?: string;
  seller_nationality?: string;
  shop_id?: string | number | null;
  shop_name?: string;
  shop_slug?: string;
  platform_joined_date?: string | null;
  created_at?: string | null;
  createdAt?: string | null;
  shop_logo_url?: string;
  shop_banner_url?: string;
  shop_description?: string;
  shop_type?: SpaceType | string;
  business_email?: string;
  business_phone?: string;
  alternate_business_phone?: string;
  customer_support_numbers?: Array<{ label?: string; number: string }>;
  business_social_links?: Array<{ name: string; url: string }>;
  space_name?: string;
  space_type?: SpaceType | string;
  full_name?: string;
  email?: string;
  phone?: string;
  user_id?: string | number;
  categories?: string[];
  subcategories?: string[];
  date_of_birth?: string;
  gender?: string;
  nationality?: string;
  account_status?: string;
  subscription_tier?: string;
  feature_toggles?: string[];
  verification_status?: string;
  email_verified?: boolean;
  phone_verified?: boolean;
  business_info?: Partial<BusinessInfo>;
  [key: string]: unknown;
}

interface AuthContextValue {
  currentUser: SellerProfile | null;
  token: string | null;
  loading: boolean;
  login: (credentials: Record<string, string>) => Promise<Record<string, unknown>>;
  logout: () => void;
  register: (data: Record<string, unknown>) => Promise<Record<string, unknown>>;
  verifyOTP: (data: Record<string, string>) => Promise<Record<string, unknown>>;
  setCurrentUserData: (nextUser: SellerProfile) => void;
  syncUserFromBackend: (existingToken: string, existingExpiresAt?: number) => Promise<void>;
  isAuthenticated: boolean;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const SESSION_EXPIRES_KEY = 'sellerSessionExpiresAt';
const PENDING_REGISTRATION_STORAGE_KEY = 'sellerPendingRegistration';
const SESSION_MAX_AGE_MS = 24 * 60 * 60 * 1000;

export interface PendingRegistrationState {
  email: string;
  pendingToken?: string;
}

export const readPendingRegistration = (): PendingRegistrationState | null => {
  if (typeof window === 'undefined') return null;

  try {
    const raw = sessionStorage.getItem(PENDING_REGISTRATION_STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<PendingRegistrationState>;
    const email = typeof parsed?.email === 'string' ? parsed.email.trim() : '';
    const pendingToken =
      typeof parsed?.pendingToken === 'string' && parsed.pendingToken.trim()
        ? parsed.pendingToken.trim()
        : undefined;

    if (!email && !pendingToken) return null;
    return { email, pendingToken };
  } catch {
    return null;
  }
};

export const writePendingRegistration = (nextState: PendingRegistrationState): void => {
  if (typeof window === 'undefined') return;

  const email = nextState.email.trim();
  const pendingToken = nextState.pendingToken?.trim();
  if (!email && !pendingToken) return;

  try {
    sessionStorage.setItem(
      PENDING_REGISTRATION_STORAGE_KEY,
      JSON.stringify({ email, ...(pendingToken ? { pendingToken } : {}) })
    );
  } catch {
    // Ignore storage quota/access errors; route state still carries the payload.
  }
};

export const clearPendingRegistration = (): void => {
  if (typeof window === 'undefined') return;

  try {
    sessionStorage.removeItem(PENDING_REGISTRATION_STORAGE_KEY);
  } catch {
    // Ignore storage access errors.
  }
};

const decodeJwtPayload = (token: string): Record<string, unknown> | null => {
  if (!token || typeof token !== 'string') return null;

  const parts = token.split('.');
  if (parts.length < 2) return null;

  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padding = '='.repeat((4 - (base64.length % 4)) % 4);
    const json = atob(base64 + padding);
    return JSON.parse(json) as Record<string, unknown>;
  } catch {
    return null;
  }
};

const getSessionExpiryFromToken = (token: string): number => {
  const payload = decodeJwtPayload(token);
  if (payload?.exp && Number.isFinite(Number(payload.exp))) {
    return Number(payload.exp) * 1000;
  }

  return Date.now() + SESSION_MAX_AGE_MS;
};

const persistAuth = ({ token, seller, expiresAt }: { token: string; seller: SellerProfile; expiresAt: number }): void => {
  localStorage.setItem('sellerToken', token);
  localStorage.setItem('sellerUser', JSON.stringify(seller));
  localStorage.setItem(SESSION_EXPIRES_KEY, String(expiresAt));
};

const clearPersistedAuth = (): void => {
  localStorage.removeItem('sellerToken');
  localStorage.removeItem('sellerUser');
  localStorage.removeItem(SESSION_EXPIRES_KEY);
};

const readPersistedAuth = (): { token: string; seller: SellerProfile; expiresAt: number } | null => {
  const storedToken = localStorage.getItem('sellerToken');
  const storedUser = localStorage.getItem('sellerUser');
  const storedExpiry = localStorage.getItem(SESSION_EXPIRES_KEY);

  if (!storedToken || !storedUser) {
    return null;
  }

  try {
    const parsedUser = normalizeSellerProfile(JSON.parse(storedUser) as Partial<SellerProfile>);
    if (!parsedUser) {
      return null;
    }

    const derivedExpiry = getSessionExpiryFromToken(storedToken);
    const parsedExpiry = Number(storedExpiry);
    const expiresAt = Number.isFinite(parsedExpiry) && parsedExpiry > 0 ? parsedExpiry : derivedExpiry;

    return { token: storedToken, seller: parsedUser, expiresAt };
  } catch {
    return null;
  }
};

const normalizeSpaceTypeValue = (value: unknown): SpaceType => {
  const normalized = String(value || '')
    .trim()
    .toLowerCase();

  if (['goods', 'good', 'goods_seller', 'product', 'products'].includes(normalized)) return 'goods';
  if (['services', 'service', 'service_seller', 'service_provider'].includes(normalized)) return 'services';
  if (['hybrid', 'hybrid_seller'].includes(normalized)) return 'hybrid_seller';
  return 'goods';
};

const normalizeKey = (value: unknown): string =>
  String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');

const mapSpaceType = (value: unknown): SpaceType => {
  return normalizeSpaceTypeValue(normalizeKey(value));
};

const normalizeRegistrationList = (value: unknown): string[] => {
  const result: string[] = [];
  const seen = new Set<string>();

  normalizeTaxonomyValues(value).forEach((item) => {
    const normalized = normalizeKey(item);
    if (!normalized || seen.has(normalized)) {
      return;
    }

    seen.add(normalized);
    result.push(normalized);
  });

  return result;
};

const normalizeSellerProfile = (seller: Partial<SellerProfile> | null): SellerProfile | null => {
  if (!seller) return null;

  const rawSpaceType =
    seller.shop_type ||
    seller.space_type ||
    seller.seller_type;
  const fallbackSpaceType = normalizeSpaceTypeValue(rawSpaceType || 'goods');
  const normalizedCategories = normalizeRequiredCategories(normalizeRegistrationList(seller.categories));
  const normalizedSubcategories = normalizeSubcategories(normalizeRegistrationList(seller.subcategories));

  const resolvedShopName = String(
    seller.shop_name ||
    seller.business_info?.business_name ||
    ''
  ).trim();

  const isEmailVerified = Boolean(
    seller.email_verified ?? false
  );
  const isPhoneVerified = Boolean(
    seller.phone_verified ?? false
  );
  const verificationStatus = String(
    seller.seller_verification_status ||
    seller.verification_status ||
    (isEmailVerified ? 'verified' : 'unverified')
  );
  const accountStatus = String(
    seller.seller_account_status ||
    seller.account_status ||
    'approved'
  );

  const seller_id = seller.seller_id !== undefined ? String(seller.seller_id) : (seller.user_id !== undefined ? String(seller.user_id) : '');
  const user_id = seller.user_id !== undefined ? String(seller.user_id) : seller_id;
  const shop_id = seller.shop_id !== undefined ? String(seller.shop_id) : null;
  const seller_date_of_birth = String(seller.seller_date_of_birth || seller.date_of_birth || '').trim();
  const seller_gender = String(seller.seller_gender || seller.gender || '').trim();
  const seller_nationality = String(seller.seller_nationality || seller.nationality || '').trim();
  const seller_profile_image =
    typeof seller.seller_profile_image === 'string' && seller.seller_profile_image.trim()
      ? seller.seller_profile_image.trim()
      : null;
  const seller_full_name = String(seller.seller_full_name || seller.full_name || '').trim();
  const seller_email = String(seller.seller_email || seller.email || '').trim();
  const seller_phone_number = String(seller.seller_phone_number || seller.phone || '').trim();

  return {
    ...seller,
    seller_id,
    user_id,
    seller_full_name,
    full_name: seller_full_name,
    seller_email,
    email: seller_email,
    seller_phone_number,
    phone: seller_phone_number,
    seller_profile_image,
    seller_date_of_birth,
    date_of_birth: seller_date_of_birth,
    seller_gender,
    gender: seller_gender,
    seller_nationality,
    nationality: seller_nationality,
    shop_id,
    shop_name: resolvedShopName,
    shop_type: fallbackSpaceType,
    space_name: resolvedShopName,
    space_type: fallbackSpaceType,
    categories: normalizedCategories,
    subcategories: normalizedSubcategories,
    account_status: accountStatus,
    seller_account_status: accountStatus,
    subscription_tier: String(seller.subscription_tier || 'basic'),
    feature_toggles: Array.isArray(seller.feature_toggles) ? seller.feature_toggles : [],
    verification_status: verificationStatus,
    seller_verification_status: verificationStatus,
    email_verified: isEmailVerified,
    phone_verified: isPhoneVerified,
    business_info: {
      ...(seller.business_info || {}),
      business_name: seller.business_info?.business_name || resolvedShopName,
      business_email: seller.business_info?.business_email ?? String(seller.business_email || ''),
      business_phone: seller.business_info?.business_phone ?? String(seller.business_phone || '')
    }
  };
};

interface ProfileResponse {
  profile: {
    seller_id?: string | number;
    seller_full_name?: string;
    seller_email?: string;
    seller_phone_number?: string;
    seller_profile_image?: string | null;
    seller_alternate_contact_number?: string;
    seller_short_bio?: string;
    personal_social_links?: Array<{ name: string; url: string }>;
    seller_date_of_birth?: string;
    seller_gender?: string;
    seller_nationality?: string;
    created_at?: string | null;
    user_id?: string | number;
    email_verified?: boolean;
    phone_verified?: boolean;
    seller_verification_status?: string;
    seller_account_status?: string;
    [key: string]: unknown;
  };
}

interface ShopResponse {
  shop: {
    shop_id?: string | number;
    seller_id?: string | number;
    shop_name?: string;
    shop_type?: string;
    platform_joined_date?: string | null;
    createdAt?: string | null;
    created_at?: string | null;
    shop_description?: string;
    shop_logo_url?: string | null;
    shop_banner_url?: string | null;
    business_email?: string;
    business_phone?: string;
    alternate_business_phone?: string;
    customer_support_numbers?: Array<{ label?: string; number: string }>;
    business_social_links?: Array<{ name: string; url: string }>;
    categories?: string[];
    subcategories?: string[];
    [key: string]: unknown;
  };
}

const mapProfileShopToSeller = (
  profile: ProfileResponse['profile'],
  shop: ShopResponse['shop']
): Partial<SellerProfile> => {
  const categories = normalizeRequiredCategories(normalizeRegistrationList(shop?.categories));
  const subcategories = normalizeSubcategories(normalizeRegistrationList(shop?.subcategories));
  const seller_id = profile.seller_id ?? shop?.seller_id ?? profile.user_id ?? '';
  const seller_full_name = profile.seller_full_name ?? '';
  const seller_email = profile.seller_email ?? '';
  const seller_phone_number = profile.seller_phone_number ?? '';
  const shop_id = shop?.shop_id ?? null;
  const shop_name = shop?.shop_name ?? '';
  const seller_date_of_birth = profile.seller_date_of_birth ?? '';
  const seller_gender = String(profile.seller_gender || profile.gender || '');
  const seller_nationality = String(profile.seller_nationality || profile.nationality || '');
  const seller_profile_image =
    typeof profile.seller_profile_image === 'string' && profile.seller_profile_image.trim()
      ? profile.seller_profile_image.trim()
      : null;
  const shop_type = normalizeSpaceTypeValue(shop?.shop_type);

  const email_verified = Boolean(profile.email_verified ?? false);
  const phone_verified = Boolean(profile.phone_verified ?? false);
  const seller_verification_status = profile.seller_verification_status ?? (email_verified ? 'verified' : 'unverified');
  const seller_account_status = profile.seller_account_status ?? 'approved';

  return {
    seller_id,
    user_id: profile.user_id ?? seller_id,
    seller_full_name,
    seller_email,
    seller_phone_number,
    seller_profile_image,
    seller_alternate_contact_number: profile.seller_alternate_contact_number ?? '',
    seller_short_bio: profile.seller_short_bio ?? '',
    personal_social_links: Array.isArray(profile.personal_social_links)
      ? profile.personal_social_links
      : [],
    seller_date_of_birth,
    date_of_birth: seller_date_of_birth,
    seller_gender,
    gender: seller_gender,
    seller_nationality,
    nationality: seller_nationality,
    shop_id,
    shop_name,
    shop_type,
    platform_joined_date:
      shop?.platform_joined_date ??
      shop?.createdAt ??
      shop?.created_at ??
      (typeof profile?.created_at === 'string' ? profile.created_at : null),
    created_at:
      typeof profile?.created_at === 'string' ? profile.created_at : shop?.created_at ?? null,
    shop_logo_url: shop?.shop_logo_url ?? undefined,
    shop_banner_url: shop?.shop_banner_url ?? undefined,
    business_email: shop?.business_email ?? '',
    business_phone: shop?.business_phone ?? '',
    alternate_business_phone: shop?.alternate_business_phone ?? '',
    customer_support_numbers: Array.isArray(shop?.customer_support_numbers)
      ? shop.customer_support_numbers
      : [],
    business_social_links: Array.isArray(shop?.business_social_links)
      ? shop.business_social_links
      : [],
    categories,
    subcategories,
    business_info: {
      business_name: shop_name,
      description: shop?.shop_description ?? '',
      business_email: shop?.business_email ?? '',
      business_phone: shop?.business_phone ?? ''
    },
    seller_account_status,
    account_status: seller_account_status,
    seller_verification_status,
    verification_status: seller_verification_status,
    email_verified,
    phone_verified,
    subscription_tier: 'basic',
    feature_toggles: []
  };
};

// ─── Context ──────────────────────────────────────────────────────────────────

const AuthContext = createContext<AuthContextValue | null>(null);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<SellerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [sessionExpiresAt, setSessionExpiresAt] = useState<number | null>(null);

  const clearAuthState = useCallback((): void => {
    clearPersistedAuth();
    clearApiCache();
    setToken(null);
    setCurrentUser(null);
    setSessionExpiresAt(null);
  }, []);

  const syncFromStorage = useCallback((): void => {
    const persisted = readPersistedAuth();
    if (!persisted) {
      clearAuthState();
      return;
    }

    if (Date.now() >= persisted.expiresAt) {
      clearAuthState();
      return;
    }

    setToken(persisted.token);
    setCurrentUser(persisted.seller);
    setSessionExpiresAt(persisted.expiresAt);
  }, [clearAuthState]);

  const syncUserFromBackend = useCallback(async (existingToken: string, existingExpiresAt: number = getSessionExpiryFromToken(existingToken)): Promise<void> => {
    const [profileResponse, shopResponse] = await Promise.all([
      apiRequest('/api/profile/me', {
        method: 'GET',
        token: existingToken
      }) as Promise<ProfileResponse>,
      apiRequest('/api/shop/me', {
        method: 'GET',
        token: existingToken
      }) as Promise<ShopResponse>
    ]);

    const mergedSeller = normalizeSellerProfile(mapProfileShopToSeller(profileResponse.profile, shopResponse.shop));
    if (!mergedSeller) return;
    persistAuth({ token: existingToken, seller: mergedSeller, expiresAt: existingExpiresAt });
    setToken(existingToken);
    setSessionExpiresAt(existingExpiresAt);
    setCurrentUser(mergedSeller);
  }, []);

  const setAuthenticatedUser = useCallback(({ token: nextToken, seller, expiresAt }: { token: string; seller: Partial<SellerProfile>; expiresAt?: number }): void => {
    const normalizedSeller = normalizeSellerProfile(seller);
    if (!normalizedSeller) return;
    const resolvedExpiresAt = Number.isFinite(expiresAt as number) && (expiresAt as number) > 0
      ? Number(expiresAt)
      : getSessionExpiryFromToken(nextToken);

    persistAuth({ token: nextToken, seller: normalizedSeller, expiresAt: resolvedExpiresAt });
    setToken(nextToken);
    setSessionExpiresAt(resolvedExpiresAt);
    setCurrentUser(normalizedSeller);
  }, []);

  useEffect(() => {
    const persisted = readPersistedAuth();

    if (persisted) {
      if (Date.now() >= persisted.expiresAt) {
        clearAuthState();
        setLoading(false);
        return;
      }

      setToken(persisted.token);
      setSessionExpiresAt(persisted.expiresAt);
      setCurrentUser(persisted.seller);
      setLoading(false);

      syncUserFromBackend(persisted.token, persisted.expiresAt).catch((error: Error & { status?: number }) => {
        if (error?.status === 401) {
          clearAuthState();
        }
      });

      return;
    }

    setLoading(false);
  }, [clearAuthState, syncUserFromBackend]);

  useEffect(() => {
    if (!token || !sessionExpiresAt) return;

    const remainingMs = sessionExpiresAt - Date.now();
    if (remainingMs <= 0) {
      clearAuthState();
      return;
    }

    const timeout = setTimeout(() => {
      clearAuthState();
    }, remainingMs);

    return () => clearTimeout(timeout);
  }, [token, sessionExpiresAt]);

  useEffect(() => {
    setUnauthorizedHandler(async (error) => {
      if (error.status === 401) {
        clearAuthState();
      }
    });

    return () => setUnauthorizedHandler(null);
  }, [clearAuthState]);

  useEffect(() => {
    const handleStorageChange = (event: StorageEvent) => {
      if (![ 'sellerToken', 'sellerUser', SESSION_EXPIRES_KEY ].includes(event.key || '')) {
        return;
      }

      if (!event.newValue) {
        clearAuthState();
        return;
      }

      if (event.key === 'sellerUser' || event.key === SESSION_EXPIRES_KEY) {
        syncFromStorage();
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [clearAuthState, syncFromStorage]);

  const login = useCallback(async (credentials: Record<string, string>): Promise<Record<string, unknown>> => {
    const response = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: credentials
    }) as { token: string; seller: Partial<SellerProfile>; sessionExpiresAt?: number };

    setAuthenticatedUser({ token: response.token, seller: response.seller, expiresAt: response.sessionExpiresAt });
    syncUserFromBackend(response.token, response.sessionExpiresAt).catch(() => {});
    return response as Record<string, unknown>;
  }, [setAuthenticatedUser, syncUserFromBackend]);

  const logout = useCallback((): void => {
    clearAuthState();
  }, [clearAuthState]);

  const register = useCallback(async (data: Record<string, unknown>): Promise<Record<string, unknown>> => {
    const normalizedCategories = normalizeRequiredCategories(normalizeRegistrationList(data.categories));
    const normalizedSubcategories = normalizeSubcategories(normalizeRegistrationList(data.subcategories));

    const rawPassword = String(data.seller_password || data.password || '').trim();
    const resolvedShopName = String(data.shop_name || '').trim();
    const resolvedType = mapSpaceType(data.shop_type || data.space_type);
    const resolvedEmail = String(data.seller_email || data.email || '').trim();

    const response = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: {
        seller_full_name: data.seller_full_name || data.fullName,
        seller_email: resolvedEmail,
        ...(data.seller_phone_number || data.phone ? {
          seller_phone_number: data.seller_phone_number || data.phone
        } : {}),
        password: rawPassword,
        seller_password: rawPassword,
        shop_name: resolvedShopName,
        shop_type: resolvedType,
        categories: normalizedCategories,
        subcategories: normalizedSubcategories
      }
    }) as Record<string, unknown>;

    const pendingToken = typeof response?.pendingToken === 'string' ? response.pendingToken : undefined;
    const responseEmail = typeof response?.email === 'string' ? response.email : resolvedEmail;
    if (responseEmail || pendingToken) {
      writePendingRegistration({ email: responseEmail, pendingToken });
    }

    return response;
  }, []);

  const verifyOTP = useCallback(async (data: Record<string, string>): Promise<Record<string, unknown>> => {
    const payload: Record<string, string> = {};
    const cleanEmail = data.email?.trim();
    if (cleanEmail) payload.email = cleanEmail;
    if (data.phone) payload.phone = data.phone;
    if (data.otp) payload.otp = data.otp;
    if (data.emailOtp) payload.emailOtp = data.emailOtp;
    if (data.phoneOtp) payload.phoneOtp = data.phoneOtp;

    if (data.pendingToken) {
      payload.pendingToken = data.pendingToken;
    } else if (cleanEmail) {
      const pendingState = readPendingRegistration();
      if (
        pendingState?.pendingToken &&
        pendingState.email.toLowerCase() === cleanEmail.toLowerCase()
      ) {
        payload.pendingToken = pendingState.pendingToken;
      }
    }

    const response = await apiRequest('/api/auth/verify-otp', {
      method: 'POST',
      body: payload
    }) as { token: string; seller: Partial<SellerProfile>; sessionExpiresAt?: number };

    clearPendingRegistration();
    setAuthenticatedUser({ token: response.token, seller: response.seller, expiresAt: response.sessionExpiresAt });
    syncUserFromBackend(response.token, response.sessionExpiresAt).catch(() => {});
    return response as Record<string, unknown>;
  }, [setAuthenticatedUser, syncUserFromBackend]);

  const setCurrentUserData = useCallback((nextUser: SellerProfile): void => {
    if (!token) return;
    const normalizedSeller = normalizeSellerProfile(nextUser);
    if (!normalizedSeller) return;
    const expiresAt = sessionExpiresAt || getSessionExpiryFromToken(token);
    persistAuth({ token, seller: normalizedSeller, expiresAt });
    setSessionExpiresAt(expiresAt);
    setCurrentUser(normalizedSeller);
  }, [sessionExpiresAt, token]);

  const value = useMemo<AuthContextValue>(() => ({
    currentUser,
    token,
    loading,
    login,
    logout,
    register,
    verifyOTP,
    setCurrentUserData,
    syncUserFromBackend,
    isAuthenticated: !!token && !!currentUser
  }), [currentUser, loading, login, logout, register, setCurrentUserData, syncUserFromBackend, token, verifyOTP]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextValue => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
