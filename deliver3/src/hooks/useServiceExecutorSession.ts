import { useMemo } from "react";

import { readSessionCookies } from "@/lib/session";
import { useAuthStore } from "@/store/authStore";

export function useServiceExecutorSession() {
  const employeeId = useAuthStore((state) => state.profile?.employeeId ?? "");
  const profileRole = useAuthStore((state) => state.profile?.role ?? null);
  const storeToken = useAuthStore((state) => state.token);

  return useMemo(() => {
    const session = readSessionCookies();
    const sessionToken = storeToken || session.token;
    const sessionRole = profileRole ?? session.role;

    return {
      token: sessionToken,
      employeeId,
      ready: Boolean(sessionToken && sessionRole === "service-executor"),
    };
  }, [employeeId, profileRole, storeToken]);
}
