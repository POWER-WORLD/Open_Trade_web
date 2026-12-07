import { create } from "zustand";
import type { AccountStatus, AuthSession, LoginPayload, OpsUserProfile } from "@/types/auth";
import { login as loginRequest } from "@/services/auth";
import { fetchCurrentEmployee } from "@/services/applications";
import { ApiError } from "@/services/http";
import { clearSessionCookies, setSessionCookies } from "@/lib/session";

const sessionResetters = new Set<() => void>();

export function registerSessionResetter(resetFn: () => void): () => void {
  sessionResetters.add(resetFn);
  return () => {
    sessionResetters.delete(resetFn);
  };
}

interface AuthState {
  profile: OpsUserProfile | null;
  token: string | null;
  hydratedToken: string | null;
  status: "idle" | "loading" | "authenticated" | "error";
  error: string | null;
  setSession: (session: AuthSession) => void;
  hydrateSession: (token: string) => Promise<void>;
  login: (payload: LoginPayload) => Promise<void>;
  logout: () => void;
}

let inFlightHydration: Promise<void> | null = null;
let inFlightToken: string | null = null;

export const useAuthStore = create<AuthState>((set, get) => ({
  profile: null,
  token: null,
  hydratedToken: null,
  status: "idle",
  error: null,
  setSession: (session) => {
    setSessionCookies(session.token, session.profile.role);
    set({
      profile: session.profile,
      token: session.token,
      hydratedToken: session.token,
      status: "authenticated",
      error: null,
    });
  },
  hydrateSession: async (token) => {
    if (!token) {
      return;
    }

    const { hydratedToken, profile } = get();
    if (hydratedToken === token && profile) {
      return;
    }

    if (inFlightHydration && inFlightToken === token) {
      return inFlightHydration;
    }

    inFlightToken = token;
    inFlightHydration = (async () => {
      try {
        const result = await fetchCurrentEmployee(token);
        if (result.mustChangePassword) {
          get().logout();
          if (typeof window !== "undefined") {
            window.location.assign("/login?password_rotation_required=1");
          }
          return;
        }
        set({
          token,
          hydratedToken: token,
          status: "authenticated",
          error: null,
          profile: {
            id: result.employeeId,
            employeeId: result.employeeId,
            name: result.name,
            email: result.email,
            shop_id: result.shop_id ?? null,
            shop_name: result.shop_name ?? null,
            role: result.role,
            status: (result.status as AccountStatus) || "active",
          },
        });
      } catch (error) {
        if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
          get().logout();
        }
      } finally {
        if (inFlightToken === token) {
          inFlightHydration = null;
          inFlightToken = null;
        }
      }
    })();

    return inFlightHydration;
  },
  login: async (payload) => {
    set({ status: "loading", error: null });
    try {
      const session: AuthSession = await loginRequest(payload);
      setSessionCookies(session.token, session.profile.role);
      set({
        profile: session.profile,
        token: session.token,
        hydratedToken: session.token,
        status: "authenticated",
        error: null,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to log in";
      set({ status: "error", error: message, token: null, profile: null, hydratedToken: null });
      clearSessionCookies();
    }
  },
  logout: () => {
    clearSessionCookies();
    inFlightHydration = null;
    inFlightToken = null;
    set({ profile: null, token: null, hydratedToken: null, status: "idle", error: null });
    for (const resetFn of sessionResetters) {
      resetFn();
    }
  },
}));
