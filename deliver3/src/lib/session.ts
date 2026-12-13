export const SESSION_COOKIE = "openatrade_session";
export const ROLE_COOKIE = "openatrade_role";
export const PASSWORD_CHANGE_COOKIE = "openatrade_must_change_password";

export interface SessionCookies {
  token: string;
  role: string | null;
  mustChangePassword: boolean;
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
  const mustChange = readCookieValue(PASSWORD_CHANGE_COOKIE);

  return {
    token,
    role: role || null,
    mustChangePassword: mustChange === "1" || mustChange === "true",
  };
}

export function setSessionCookies(token: string, role: string, mustChangePassword = false) {
  if (typeof document === "undefined") {
    return;
  }

  const secureFlag =
    typeof window !== "undefined" && window.location.protocol === "https:" ? "; Secure" : "";
  const base = `path=/; SameSite=Lax${secureFlag}`;
  document.cookie = `${SESSION_COOKIE}=${encodeURIComponent(token)}; ${base}`;
  document.cookie = `${ROLE_COOKIE}=${encodeURIComponent(role)}; ${base}`;

  if (mustChangePassword) {
    document.cookie = `${PASSWORD_CHANGE_COOKIE}=1; ${base}`;
  } else {
    document.cookie = `${PASSWORD_CHANGE_COOKIE}=; path=/; SameSite=Lax; expires=Thu, 01 Jan 1970 00:00:00 GMT${secureFlag}`;
  }
}

export function clearSessionCookies() {
  if (typeof document === "undefined") {
    return;
  }

  const secureFlag =
    typeof window !== "undefined" && window.location.protocol === "https:" ? "; Secure" : "";
  const expired = `path=/; SameSite=Lax; expires=Thu, 01 Jan 1970 00:00:00 GMT${secureFlag}`;
  document.cookie = `${SESSION_COOKIE}=; ${expired}`;
  document.cookie = `${ROLE_COOKIE}=; ${expired}`;
  document.cookie = `${PASSWORD_CHANGE_COOKIE}=; ${expired}`;
}
