const TOKEN_STORAGE_KEY = 'buyer_auth_token';
const REFRESH_TOKEN_STORAGE_KEY = 'buyer_auth_refresh_token';
const USER_STORAGE_KEY = 'buyer_auth_user';
const REDIRECT_AFTER_LOGIN_KEY = 'buyer_redirect_after_login';
const AUTH_NOTICE_KEY = 'buyer_auth_notice';

export const AUTH_CHANGED_EVENT_NAME = 'buyer:auth-changed';

function notifyAuthChanged() {
  if (typeof window === 'undefined') {
    return;
  }

  window.dispatchEvent(new Event(AUTH_CHANGED_EVENT_NAME));
}

export function getToken() {
  if (typeof window === 'undefined') {
    return null;
  }

  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setToken(token) {
  if (typeof window === 'undefined') {
    return;
  }

  localStorage.setItem(TOKEN_STORAGE_KEY, token);
  notifyAuthChanged();
}

export function getRefreshToken() {
  if (typeof window === 'undefined') {
    return null;
  }

  return localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY);
}

export function setRefreshToken(refreshToken) {
  if (typeof window === 'undefined') {
    return;
  }

  localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, refreshToken);
  notifyAuthChanged();
}

export function getUser() {
  if (typeof window === 'undefined') {
    return null;
  }

  const raw = localStorage.getItem(USER_STORAGE_KEY);

  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function setUser(user) {
  if (typeof window === 'undefined') {
    return;
  }

  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  notifyAuthChanged();
}

export function setAuthData(token, user, refreshToken) {
  setToken(token);

  if (refreshToken) {
    setRefreshToken(refreshToken);
  }

  if (user) {
    setUser(user);
  }
}

export function setRedirectAfterLogin(path) {
  if (typeof window === 'undefined') {
    return;
  }

  if (!path) {
    localStorage.removeItem(REDIRECT_AFTER_LOGIN_KEY);
    return;
  }

  localStorage.setItem(REDIRECT_AFTER_LOGIN_KEY, path);
}

export function getRedirectAfterLogin() {
  if (typeof window === 'undefined') {
    return null;
  }

  return localStorage.getItem(REDIRECT_AFTER_LOGIN_KEY);
}

export function clearRedirectAfterLogin() {
  if (typeof window === 'undefined') {
    return;
  }

  localStorage.removeItem(REDIRECT_AFTER_LOGIN_KEY);
}

export function redirectToLogin(redirectPath = '', notice = 'Please login to continue') {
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

export function setAuthNotice(message) {
  if (typeof window === 'undefined') {
    return;
  }

  if (!message) {
    localStorage.removeItem(AUTH_NOTICE_KEY);
    return;
  }

  localStorage.setItem(AUTH_NOTICE_KEY, message);
}

export function consumeAuthNotice() {
  if (typeof window === 'undefined') {
    return null;
  }

  const message = localStorage.getItem(AUTH_NOTICE_KEY);

  if (message) {
    localStorage.removeItem(AUTH_NOTICE_KEY);
  }

  return message;
}

export function clearAuthData() {
  if (typeof window === 'undefined') {
    return;
  }

  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
  localStorage.removeItem(USER_STORAGE_KEY);
  localStorage.removeItem(AUTH_NOTICE_KEY);
  notifyAuthChanged();
}

export function logout() {
  clearAuthData();
}

export function isAuthenticated() {
  return Boolean(getToken());
}

export function getBuyerDisplayName(user) {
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

export function getBuyerGreetingName(nameOrUser) {
  const name = typeof nameOrUser === 'string' ? nameOrUser : getBuyerDisplayName(nameOrUser);
  const trimmed = (name || '').trim();
  if (!trimmed || trimmed.toLowerCase() === 'buyer') {
    return 'Buyer';
  }

  const baseName = trimmed.includes('@') ? trimmed.split('@')[0] : trimmed;
  const firstName = baseName.split(/\s+/)[0];
  return firstName || 'Buyer';
}
