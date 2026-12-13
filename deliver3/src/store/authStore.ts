import { create } from "zustand";
import type {
  AuthSession,
  LoginPayload,
  OpsUserProfile,
  TokenScope,
  UpdatePasswordPayload,
} from "@/types/auth";
import {
  fetchCurrentSession,
  login as loginRequest,
  updatePassword as updatePasswordRequest,
} from "@/services/auth";
import { ApiError, registerPasswordRotationHandler } from "@/services/http";
import { clearSessionCookies, setSessionCookies } from "@/lib/session";
import { ROUTES } from "@/constants/routes";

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
  mustChangePassword: boolean;
  tokenScope: TokenScope | null;
  pendingTemporaryPassword: string | null;
  status: "idle" | "loading" | "authenticated" | "error";
  error: string | null;
  setSession: (session: AuthSession, pendingTemporaryPassword?: string | null) => void;
  hydrateSession: (token: string) => Promise<void>;
  login: (payload: LoginPayload) => Promise<AuthSession>;
  updatePassword: (payload: Omit<UpdatePasswordPayload, "token">) => Promise<AuthSession>;
  enforcePasswordRotation: () => void;
  logout: () => void;
}

let inFlightHydration: Promise<void> | null = null;
let inFlightToken: string | null = null;

export const useAuthStore = create<AuthState>((set, get) => ({
  profile: null,
  token: null,
  hydratedToken: null,
  mustChangePassword: false,
  tokenScope: null,
  pendingTemporaryPassword: null,
  status: "idle",
  error: null,
  setSession: (session, pendingTemporaryPassword = null) => {
    const mustChange = Boolean(
      session.mustChangePassword ||
        session.tokenScope === "password_reset_only" ||
        session.profile.mustChangePassword
    );
    const scope: TokenScope = mustChange ? "password_reset_only" : "full_access";
    setSessionCookies(session.token, session.profile.role, mustChange);
    set({
      profile: {
        ...session.profile,
        mustChangePassword: mustChange,
        must_change_password: mustChange,
        passwordResetRequired: mustChange,
        tokenScope: scope,
      },
      token: session.token,
      hydratedToken: session.token,
      mustChangePassword: mustChange,
      tokenScope: scope,
      pendingTemporaryPassword: mustChange ? pendingTemporaryPassword : null,
      status: "authenticated",
      error: null,
    });
  },
  enforcePasswordRotation: () => {
    const { token, profile } = get();
    if (token && profile) {
      setSessionCookies(token, profile.role, true);
      set({
        mustChangePassword: true,
        tokenScope: "password_reset_only",
        profile: {
          ...profile,
          mustChangePassword: true,
          must_change_password: true,
          passwordResetRequired: true,
          tokenScope: "password_reset_only",
        },
      });
    }
    if (typeof window !== "undefined" && window.location.pathname !== ROUTES.updatePassword) {
      window.location.assign(ROUTES.updatePassword);
    }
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
        const session = await fetchCurrentSession(token);
        const mustChange = Boolean(
          session.mustChangePassword || session.tokenScope === "password_reset_only"
        );
        setSessionCookies(token, session.profile.role, mustChange);
        set({
          token,
          hydratedToken: token,
          mustChangePassword: mustChange,
          tokenScope: session.tokenScope,
          status: "authenticated",
          error: null,
          profile: session.profile,
        });

        if (
          mustChange &&
          typeof window !== "undefined" &&
          window.location.pathname !== ROUTES.updatePassword
        ) {
          window.location.assign(ROUTES.updatePassword);
        }
      } catch (error) {
        if (error instanceof ApiError && error.code === "PASSWORD_CHANGE_REQUIRED") {
          get().enforcePasswordRotation();
          return;
        }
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
      const session = await loginRequest(payload);
      get().setSession(
        session,
        session.mustChangePassword ? payload.password : null
      );
      return session;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to log in";
      set({
        status: "error",
        error: message,
        token: null,
        profile: null,
        hydratedToken: null,
        mustChangePassword: false,
        tokenScope: null,
        pendingTemporaryPassword: null,
      });
      clearSessionCookies();
      throw error;
    }
  },
  updatePassword: async (payload) => {
    set({ status: "loading", error: null });
    try {
      const currentState = get();
      const session = await updatePasswordRequest({
        ...payload,
        token: currentState.token,
        employeeId: payload.employeeId ?? currentState.profile?.employeeId,
        currentPassword: payload.currentPassword ?? currentState.pendingTemporaryPassword ?? undefined,
        role: payload.role ?? currentState.profile?.role,
      });
      get().setSession(
        {
          ...session,
          mustChangePassword: false,
          passwordResetRequired: false,
          tokenScope: "full_access",
        },
        null
      );
      return session;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to update password";
      set({ status: "error", error: message });
      throw error;
    }
  },
  logout: () => {
    clearSessionCookies();
    inFlightHydration = null;
    inFlightToken = null;
    set({
      profile: null,
      token: null,
      hydratedToken: null,
      mustChangePassword: false,
      tokenScope: null,
      pendingTemporaryPassword: null,
      status: "idle",
      error: null,
    });
    for (const resetFn of sessionResetters) {
      resetFn();
    }
  },
}));

registerPasswordRotationHandler(() => {
  useAuthStore.getState().enforcePasswordRotation();
});
