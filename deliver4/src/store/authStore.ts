import { create } from "zustand";
import type { AuthSession, LoginPayload, OpsUserProfile } from "@/types/auth";
import { login as loginRequest } from "@/services/auth";
import { clearSessionCookies, setSessionCookies } from "@/lib/session";

interface AuthState {
  profile: OpsUserProfile | null;
  token: string | null;
  status: "idle" | "loading" | "authenticated" | "error";
  error: string | null;
  login: (payload: LoginPayload) => Promise<void>;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  profile: null,
  token: null,
  status: "idle",
  error: null,
  login: async (payload) => {
    set({ status: "loading", error: null });
    try {
      const session: AuthSession = await loginRequest(payload);
      setSessionCookies(session.token, session.profile.role);
      set({ profile: session.profile, token: session.token, status: "authenticated" });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to log in";
      set({ status: "error", error: message, token: null, profile: null });
      clearSessionCookies();
    }
  },
  logout: () => {
    clearSessionCookies();
    set({ profile: null, token: null, status: "idle", error: null });
  }
}));
