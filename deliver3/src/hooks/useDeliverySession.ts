import { useMemo } from "react";

import { readSessionCookies } from "@/lib/session";
import { useAuthStore } from "@/store/authStore";

export function useDeliverySession() {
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

        return Boolean(sessionToken && sessionRole === "delivery-agent");
      })()
    }),
    [profile?.employeeId, token]
  );
}
