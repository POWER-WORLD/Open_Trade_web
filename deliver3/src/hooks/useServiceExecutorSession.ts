import { useMemo } from "react";

import { readSessionCookies } from "@/lib/session";
import { useAuthStore } from "@/store/authStore";

export function useServiceExecutorSession() {
  const profile = useAuthStore((state) => state.profile);
  const token = useAuthStore((state) => state.token);

  return useMemo(
    () => ({
      token: (() => {
        const session = readSessionCookies();
        return token || session.token;
      })(),
      employeeId: profile?.employeeId ?? "",
      ready: (() => {
        const session = readSessionCookies();
        const sessionToken = token || session.token;
        const sessionRole = profile?.role ?? session.role;

        return Boolean(sessionToken && sessionRole === "service-executor");
      })()
    }),
    [profile?.employeeId, profile?.role, token]
  );
}
