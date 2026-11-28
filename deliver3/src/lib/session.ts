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

  const secureFlag =
    typeof window !== "undefined" && window.location.protocol === "https:" ? "; Secure" : "";
  const base = `path=/; SameSite=Lax${secureFlag}`;
  document.cookie = `${SESSION_COOKIE}=${encodeURIComponent(token)}; ${base}`;
  document.cookie = `${ROLE_COOKIE}=${encodeURIComponent(role)}; ${base}`;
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
}
