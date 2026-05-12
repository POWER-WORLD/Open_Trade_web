import { useMemo } from "react";

import { useAuthStore } from "@/store/authStore";

export function useDeliverySession() {
  const profile = useAuthStore((state) => state.profile);
  const token = useAuthStore((state) => state.token);

  return useMemo(
    () => ({
      token,
      employeeId: profile?.employeeId ?? "",
      ready: Boolean(token && profile?.employeeId)
    }),
    [profile?.employeeId, token]
  );
}
