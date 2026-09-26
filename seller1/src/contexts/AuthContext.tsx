import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { apiRequest, setUnauthorizedHandler } from '@/services/apiClient';

// ─── Types ────────────────────────────────────────────────────────────────────

type SpaceType = 'goods' | 'services' | 'hybrid_seller';

interface BusinessInfo {
  business_name: string;
  description?: string;
  business_email: string;
  business_phone: string;
}

interface SellerProfile {
  seller_id?: string | number;
  seller_full_name?: string;
  seller_email?: string;
  seller_phone_number?: string;
  seller_profile_image?: string;
  seller_verification_status?: string;
  seller_account_status?: string;
  seller_date_of_birth?: string;
  shop_id?: string | number | null;
  shop_name?: string;
  shop_slug?: string;
  shop_logo_url?: string;
  shop_banner_url?: string;
  shop_description?: string;
  user_id?: string | number;
  userId?: string | number;
  sellerId?: string | number;
  shopId?: string | number;
  fullName?: string;
  email?: string;
  emailAddress?: string;
  phone?: string;
  phoneNumber?: string;
  spaceName?: string;
  space_name?: string;
  space_type?: SpaceType | string;
  spaceType?: SpaceType | string;
  categories?: string[];
  category?: string | string[];
  subcategories?: string[];
  subcategory?: string | string[];
  dateOfBirth?: string;
  date_of_birth?: string;
  account_status?: string;
  subscription_tier?: string;
  feature_toggles?: string[];
  verification_status?: string;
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
const SESSION_MAX_AGE_MS = 24 * 60 * 60 * 1000;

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

const normalizeToArray = (value: unknown): string[] => {
  if (Array.isArray(value)) {
    return (value as unknown[])
      .flatMap((item) => normalizeToArray(item))
      .filter(Boolean) as string[];
  }

  if (typeof value === 'string') {
    return value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return [];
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

  normalizeToArray(value).forEach((item) => {
    const normalized = normalizeKey(item);
    if (!normalized || seen.has(normalized)) {
      return;
    }

    seen.add(normalized);
    result.push(normalized);
  });

  return result;
};

const normalizeTaxonomyList = (...values: unknown[]): string[] => normalizeRegistrationList(values);

const normalizeSellerProfile = (seller: Partial<SellerProfile> | null): SellerProfile | null => {
  if (!seller) return null;

  const rawSpaceType =
    seller.space_type ||
    seller.spaceType ||
    seller.shop_type ||
    seller.shopType ||
    seller.seller_type ||
    seller.sellerType;
  const fallbackSpaceType = normalizeSpaceTypeValue(rawSpaceType || 'goods');
  const normalizedCategories = normalizeTaxonomyList(seller.categories, seller.category);
  const normalizedSubcategories = normalizeTaxonomyList(seller.subcategories, seller.subcategory);

  const resolvedShopName =
    (seller.shop_name as string) ||
    (seller.spaceName as string) ||
    (seller.space_name as string) ||
    (seller.shopName as string) ||
    '';

  const isEmailVerified = Boolean(
    seller.email_verified ?? seller.emailVerified ?? false
  );
  const isPhoneVerified = Boolean(
    seller.phone_verified ?? seller.phoneVerified ?? false
  );
  const verificationStatus =
    (seller.seller_verification_status as string) ||
    (seller.verification_status as string) ||
    (isEmailVerified ? 'verified' : 'unverified');
  const accountStatus = (seller.seller_account_status as string) || (seller.account_status as string) || 'approved';

    return {
      ...seller,
      dateOfBirth: seller.dateOfBirth || seller.date_of_birth || '',
      date_of_birth: seller.date_of_birth || seller.dateOfBirth || '',
      seller_id: seller.seller_id || seller.user_id || seller.userId,
      sellerId: seller.seller_id || seller.user_id || seller.userId,
      user_id: seller.user_id || seller.seller_id || seller.userId,
      userId: seller.user_id || seller.seller_id || seller.userId,
      shop_id: seller.shop_id || seller.shopId || null,
      shopId: seller.shop_id || seller.shopId || null,
      shop_name: resolvedShopName,
      shopName: resolvedShopName,
      spaceName: resolvedShopName,
      space_name: resolvedShopName,
      space_type: fallbackSpaceType,
      spaceType: fallbackSpaceType,
      shop_type: fallbackSpaceType,
      shopType: fallbackSpaceType,
      categories: normalizedCategories,
      subcategories: normalizedSubcategories,
      account_status: accountStatus,
      seller_account_status: accountStatus,
      subscription_tier: seller.subscription_tier || 'basic',
      feature_toggles: seller.feature_toggles || [],
      verification_status: verificationStatus,
      seller_verification_status: verificationStatus,
      email_verified: isEmailVerified,
      emailVerified: isEmailVerified,
      is_verified: isEmailVerified,
      isVerified: isEmailVerified,
      phone_verified: isPhoneVerified,
      phoneVerified: isPhoneVerified,
      business_info: {
        ...(seller.business_info || {}),
        business_name: seller.business_info?.business_name || resolvedShopName,
        business_email: seller.business_info?.business_email || (seller.email as string) || '',
        business_phone: seller.business_info?.business_phone || (seller.phone as string) || ''
      }
    };
  };

interface ProfileResponse {
  profile: {
    fullName?: string;
    userId?: string | number;
    sellerId?: string | number;
    dateOfBirth?: string;
    emailAddress?: string;
    phoneNumber?: string;
    emailVerified?: boolean;
    phoneVerified?: boolean;
    email_verified?: boolean;
    phone_verified?: boolean;
    is_verified?: boolean;
    isVerified?: boolean;
    seller_verification_status?: string;
    seller_account_status?: string;
    seller_id?: string | number;
    seller_full_name?: string;
    seller_email?: string;
    seller_phone_number?: string;
    seller_date_of_birth?: string;
    user_id?: string | number;
    email?: string;
    phone?: string;
    full_name?: string;
    [key: string]: unknown;
  };
}

interface ShopResponse {
  shop: {
    shopId?: string | number;
    sellerId?: string | number;
    spaceName?: string;
    spaceType?: string;
    shopDescription?: string;
    businessEmail?: string;
    businessPhone?: string;
    categories?: string[];
    category?: string;
    subcategories?: string[];
    subcategory?: string;
    [key: string]: unknown;
  };
}

const mapProfileShopToSeller = (
  profile: ProfileResponse['profile'],
  shop: ShopResponse['shop']
): Partial<SellerProfile> => {
  const normalizedCategories = normalizeTaxonomyList(shop?.categories, shop?.category);
  const normalizedSubcategories = normalizeTaxonomyList(shop?.subcategories, shop?.subcategory);
  const resolvedSellerId = (profile.seller_id as string | number) || profile.sellerId || (shop?.seller_id as string | number) || shop?.sellerId || profile.userId || profile.user_id;
  const resolvedFullName = (profile.seller_full_name as string) || profile.fullName || (profile.full_name as string) || '';
  const resolvedEmail = (profile.seller_email as string) || profile.emailAddress || (profile.email as string) || (profile.seller_email as string) || '';
  const resolvedPhone = (profile.seller_phone_number as string) || profile.phoneNumber || (profile.phone as string) || (profile.seller_phone_number as string) || '';
  const resolvedShopId = (shop?.shop_id as string | number) || shop?.shopId;
  const resolvedShopName = (shop?.shop_name as string) || (shop?.spaceName as string) || (shop?.space_name as string) || (shop?.shopName as string) || '';
  const resolvedDob = (profile.seller_date_of_birth as string) || profile.dateOfBirth || (profile.date_of_birth as string) || '';
  const rawShopType = shop?.space_type || shop?.spaceType || shop?.shop_type || shop?.shopType;
  const resolvedSpaceType = normalizeSpaceTypeValue(rawShopType);

  const isEmailVerified = Boolean(
    profile.email_verified ?? profile.emailVerified ?? false
  );
  const isPhoneVerified = Boolean(
    profile.phone_verified ?? profile.phoneVerified ?? false
  );
  const verificationStatus = (profile.seller_verification_status as string) || (profile.verification_status as string) || (isEmailVerified ? 'verified' : 'unverified');
  const accountStatus = (profile.seller_account_status as string) || (profile.account_status as string) || 'approved';

  return {
    seller_id: resolvedSellerId,
    sellerId: resolvedSellerId,
    seller_full_name: resolvedFullName,
    fullName: resolvedFullName,
    seller_email: resolvedEmail,
    email: resolvedEmail,
    seller_phone_number: resolvedPhone,
    phone: resolvedPhone,
    seller_date_of_birth: resolvedDob,
    shop_id: resolvedShopId,
    shopId: resolvedShopId,
    shop_name: resolvedShopName,
    shopName: resolvedShopName,
    spaceName: resolvedShopName,
    space_name: resolvedShopName,
    user_id: profile.userId || profile.user_id,
    userId: profile.userId || profile.user_id,
    dateOfBirth: resolvedDob,
    date_of_birth: resolvedDob,
    email_verified: isEmailVerified,
    emailVerified: isEmailVerified,
    is_verified: isEmailVerified,
    isVerified: isEmailVerified,
    phone_verified: isPhoneVerified,
    phoneVerified: isPhoneVerified,
    space_type: resolvedSpaceType,
    spaceType: resolvedSpaceType,
    shop_type: resolvedSpaceType,
    shopType: resolvedSpaceType,
    categories: normalizedCategories,
    subcategories: normalizedSubcategories,
    business_info: {
      business_name: resolvedShopName,
      description: (shop?.shop_description as string) || shop?.shopDescription || (shop?.spaceDescription as string) || '',
      business_email: (shop?.business_email as string) || shop?.businessEmail || '',
      business_phone: (shop?.business_phone as string) || shop?.businessPhone || ''
    },
    seller_account_status: accountStatus,
    account_status: accountStatus,
    seller_verification_status: verificationStatus,
    verification_status: verificationStatus,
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
    const profileResponse = await apiRequest('/api/profile/me', {
      method: 'GET',
      token: existingToken
    }) as ProfileResponse;

    const shopResponse = await apiRequest('/api/shop/me', {
      method: 'GET',
      token: existingToken
    }) as ShopResponse;

    const mergedSeller = normalizeSellerProfile(mapProfileShopToSeller(profileResponse.profile, shopResponse.shop));
    if (!mergedSeller) return;
    persistAuth({ token: existingToken, seller: mergedSeller, expiresAt: existingExpiresAt });
    setToken(existingToken);
    setSessionExpiresAt(existingExpiresAt);
    setCurrentUser(mergedSeller);
  }, []);

  const setAuthenticatedUser = ({ token: nextToken, seller, expiresAt }: { token: string; seller: Partial<SellerProfile>; expiresAt?: number }): void => {
    const normalizedSeller = normalizeSellerProfile(seller);
    if (!normalizedSeller) return;
    const resolvedExpiresAt = Number.isFinite(expiresAt as number) && (expiresAt as number) > 0
      ? Number(expiresAt)
      : getSessionExpiryFromToken(nextToken);

    persistAuth({ token: nextToken, seller: normalizedSeller, expiresAt: resolvedExpiresAt });
    setToken(nextToken);
    setSessionExpiresAt(resolvedExpiresAt);
    setCurrentUser(normalizedSeller);
  };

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

      syncUserFromBackend(persisted.token, persisted.expiresAt).catch(() => {
        clearAuthState();
      }).finally(() => {
        setLoading(false);
      });

      return;
    }

    setLoading(false);
  }, []);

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

  const login = async (credentials: Record<string, string>): Promise<Record<string, unknown>> => {
    const response = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: credentials
    }) as { token: string; seller: Partial<SellerProfile>; sessionExpiresAt?: number };

    setAuthenticatedUser({ token: response.token, seller: response.seller, expiresAt: response.sessionExpiresAt });
    syncUserFromBackend(response.token, response.sessionExpiresAt).catch(() => {});
    return response as Record<string, unknown>;
  };

  const logout = (): void => {
    clearAuthState();
  };

  const register = async (data: Record<string, unknown>): Promise<Record<string, unknown>> => {
    const normalizedCategory = normalizeRegistrationList(data.categories);
    const normalizedSubcategory = normalizeRegistrationList(data.subcategories);

    const rawPassword = String(data.seller_password || data.password || '').trim();
    const resolvedShopName = String(data.shop_name || data.spaceName || data.space_name || '').trim();
    const resolvedType = mapSpaceType(data.shop_type || data.spaceType || data.space_type);

    return apiRequest('/api/auth/register', {
      method: 'POST',
      body: {
        seller_full_name: data.seller_full_name || data.fullName,
        seller_email: data.seller_email || data.email,
        ...(data.seller_phone_number || data.phone ? {
          seller_phone_number: data.seller_phone_number || data.phone
        } : {}),
        password: rawPassword,
        seller_password: rawPassword,
        shop_name: resolvedShopName,
        spaceName: resolvedShopName,
        space_name: resolvedShopName,
        shop_type: resolvedType,
        space_type: resolvedType,
        spaceType: resolvedType,
        categories: normalizedCategory,
        subcategories: normalizedSubcategory
      }
    }) as Promise<Record<string, unknown>>;
  };

  const verifyOTP = async (data: Record<string, string>): Promise<Record<string, unknown>> => {
    const payload: Record<string, string> = {};
    if (data.email) payload.email = data.email;
    if (data.phone) payload.phone = data.phone;
    if (data.otp) payload.otp = data.otp;
    if (data.emailOtp) payload.emailOtp = data.emailOtp;
    if (data.phoneOtp) payload.phoneOtp = data.phoneOtp;

    const response = await apiRequest('/api/auth/verify-otp', {
      method: 'POST',
      body: payload
    }) as { token: string; seller: Partial<SellerProfile>; sessionExpiresAt?: number };

    setAuthenticatedUser({ token: response.token, seller: response.seller, expiresAt: response.sessionExpiresAt });
    syncUserFromBackend(response.token, response.sessionExpiresAt).catch(() => {});
    return response as Record<string, unknown>;
  };

  const setCurrentUserData = (nextUser: SellerProfile): void => {
    if (!token) return;
    const normalizedSeller = normalizeSellerProfile(nextUser);
    if (!normalizedSeller) return;
    const expiresAt = sessionExpiresAt || getSessionExpiryFromToken(token);
    persistAuth({ token, seller: normalizedSeller, expiresAt });
    setSessionExpiresAt(expiresAt);
    setCurrentUser(normalizedSeller);
  };

  const value: AuthContextValue = {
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
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextValue => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
