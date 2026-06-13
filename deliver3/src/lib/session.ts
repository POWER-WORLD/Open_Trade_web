export const SESSION_COOKIE = "openatrade_session";
export const ROLE_COOKIE = "openatrade_role";

export interface SessionCookies {
  token: string;
  role: string | null;
}

function readCookieValue(name: string) {
  if (typeof document === "undefined") {
    return "";
  }

  const entry = document.cookie.split("; ").find((cookie) => cookie.startsWith(`${name}=`));
  return entry ? decodeURIComponent(entry.split("=").slice(1).join("=")) : "";
}

export function readSessionCookies(): SessionCookies {
  const token = readCookieValue(SESSION_COOKIE);
  const role = readCookieValue(ROLE_COOKIE);

  return {
    token,
    role: role || null
  };
}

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
