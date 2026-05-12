export const SESSION_COOKIE = "opentrade_session";
export const ROLE_COOKIE = "opentrade_role";

export function setSessionCookies(token: string, role: string) {
  if (typeof document === "undefined") {
    return;
  }

  const base = "path=/; samesite=lax";
  document.cookie = `${SESSION_COOKIE}=${token}; ${base}`;
  document.cookie = `${ROLE_COOKIE}=${role}; ${base}`;
}

export function clearSessionCookies() {
  if (typeof document === "undefined") {
    return;
  }

  document.cookie = `${SESSION_COOKIE}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
  document.cookie = `${ROLE_COOKIE}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
}
