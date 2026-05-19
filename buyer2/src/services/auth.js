const TOKEN_STORAGE_KEY = 'buyer_auth_token';
const REFRESH_TOKEN_STORAGE_KEY = 'buyer_auth_refresh_token';
const USER_STORAGE_KEY = 'buyer_auth_user';
const REDIRECT_AFTER_LOGIN_KEY = 'buyer_redirect_after_login';
const AUTH_NOTICE_KEY = 'buyer_auth_notice';

function notifyAuthChanged() {
  if (typeof window === 'undefined') {
    return;
  }

  window.dispatchEvent(new Event('buyer:auth-changed'));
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
