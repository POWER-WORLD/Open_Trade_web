import { useMemo } from "react";

import { useAuthStore } from "@/store/authStore";

export function useServiceExecutorSession() {
  const profile = useAuthStore((state) => state.profile);
  const token = useAuthStore((state) => state.token);

  return useMemo(
    () => ({
      token,
      employeeId: profile?.employeeId ?? "",
      ready: Boolean(token && profile?.employeeId && profile?.role === "service-executor")
    }),
    [profile?.employeeId, profile?.role, token]
  );
}
