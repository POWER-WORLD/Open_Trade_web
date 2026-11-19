import type { BuyerUser } from '@/types/account';

const TOKEN_STORAGE_KEY = 'buyer_auth_token';
const REFRESH_TOKEN_STORAGE_KEY = 'buyer_auth_refresh_token';
const USER_STORAGE_KEY = 'buyer_auth_user';
const REDIRECT_AFTER_LOGIN_KEY = 'buyer_redirect_after_login';
const AUTH_NOTICE_KEY = 'buyer_auth_notice';

export const AUTH_CHANGED_EVENT_NAME = 'buyer:auth-changed';

function notifyAuthChanged(): void {
  if (typeof window === 'undefined') {
    return;
  }

  window.dispatchEvent(new Event(AUTH_CHANGED_EVENT_NAME));
}

/**
 * Subscribes to authentication state changes with automatic event cleanup.
 *
 * @param listener Callback invoked when authentication data changes or is cleared.
 * @returns Clean unsubscription function.
 */
export function onAuthChanged(listener: () => void): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  window.addEventListener(AUTH_CHANGED_EVENT_NAME, listener);
  return () => {
    window.removeEventListener(AUTH_CHANGED_EVENT_NAME, listener);
  };
}

export function getToken(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }

  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setToken(token: string): void {
  if (typeof window === 'undefined') {
    return;
  }

  localStorage.setItem(TOKEN_STORAGE_KEY, token);
  notifyAuthChanged();
}

export function getRefreshToken(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }

  return localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY);
}

export function setRefreshToken(refreshToken: string): void {
  if (typeof window === 'undefined') {
    return;
  }

  localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, refreshToken);
  notifyAuthChanged();
}

export function getUser(): BuyerUser | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const raw = localStorage.getItem(USER_STORAGE_KEY);

  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as BuyerUser;
  } catch {
    return null;
  }
}

export function setUser(user: BuyerUser | null): void {
  if (typeof window === 'undefined') {
    return;
  }

  if (user) {
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(USER_STORAGE_KEY);
  }
  notifyAuthChanged();
}

export function setAuthData(token: string, user?: BuyerUser | null, refreshToken?: string | null): void {
  setToken(token);

  if (refreshToken) {
    setRefreshToken(refreshToken);
  }

  if (user) {
    setUser(user);
  }
}

export function setRedirectAfterLogin(path: string): void {
  if (typeof window === 'undefined') {
    return;
  }

  if (!path) {
    localStorage.removeItem(REDIRECT_AFTER_LOGIN_KEY);
    return;
  }

  localStorage.setItem(REDIRECT_AFTER_LOGIN_KEY, path);
}

export function getRedirectAfterLogin(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }

  return localStorage.getItem(REDIRECT_AFTER_LOGIN_KEY);
}

export function clearRedirectAfterLogin(): void {
  if (typeof window === 'undefined') {
    return;
  }

  localStorage.removeItem(REDIRECT_AFTER_LOGIN_KEY);
}

export function redirectToLogin(redirectPath = '', notice = 'Please login to continue'): string {
  if (typeof window === 'undefined') {
    return '/login';
  }

  const target = redirectPath || window.location.pathname || '/';
  if (notice) {
    setAuthNotice(notice);
  }
  setRedirectAfterLogin(target);
  return `/login?redirectAfterLogin=${encodeURIComponent(target)}`;
}

export function setAuthNotice(message: string): void {
  if (typeof window === 'undefined') {
    return;
  }

  if (!message) {
    localStorage.removeItem(AUTH_NOTICE_KEY);
    return;
  }

  localStorage.setItem(AUTH_NOTICE_KEY, message);
}

export function consumeAuthNotice(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const message = localStorage.getItem(AUTH_NOTICE_KEY);

  if (message) {
    localStorage.removeItem(AUTH_NOTICE_KEY);
  }

  return message;
}

export function clearAuthData(): void {
  if (typeof window === 'undefined') {
    return;
  }

  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
  localStorage.removeItem(USER_STORAGE_KEY);
  localStorage.removeItem(AUTH_NOTICE_KEY);
  notifyAuthChanged();
}

export function logout(): void {
  clearAuthData();
}

export function isAuthenticated(): boolean {
  return Boolean(getToken());
}

export function getBuyerDisplayName(user: Partial<BuyerUser> | null | undefined): string {
  if (!user || typeof user !== 'object') {
    return 'Buyer';
  }

  const rawBuyerFullName = typeof user.buyer_full_name === 'string' ? user.buyer_full_name.trim() : '';
  if (rawBuyerFullName) {
    return rawBuyerFullName;
  }

  const rawBuyerEmail = typeof user.buyer_email === 'string' ? user.buyer_email.trim() : '';
  if (rawBuyerEmail) {
    const emailPrefix = rawBuyerEmail.split('@')[0]?.trim();
    if (emailPrefix) {
      return emailPrefix;
    }
  }

  const legacyFullName =
    (typeof user.full_name === 'string' && user.full_name.trim()) ||
    (typeof user.fullName === 'string' && user.fullName.trim()) ||
    (typeof user.name === 'string' && user.name.trim()) ||
    '';
  if (legacyFullName) {
    return legacyFullName;
  }

  const legacyEmail = typeof user.email === 'string' ? user.email.trim() : '';
  if (legacyEmail) {
    const emailPrefix = legacyEmail.split('@')[0]?.trim();
    if (emailPrefix) {
      return emailPrefix;
    }
  }

  return 'Buyer';
}

export function getBuyerGreetingName(nameOrUser: string | Partial<BuyerUser> | null | undefined): string {
  const name = typeof nameOrUser === 'string' ? nameOrUser : getBuyerDisplayName(nameOrUser);
  const trimmed = (name || '').trim();
  if (!trimmed || trimmed.toLowerCase() === 'buyer') {
    return 'Buyer';
  }

  const baseName = trimmed.includes('@') ? trimmed.split('@')[0] : trimmed;
  const firstName = baseName.split(/\s+/)[0];
  return firstName || 'Buyer';
}
