import { useMemo } from "react";

import { readSessionCookies } from "@/lib/session";
import { useAuthStore } from "@/store/authStore";
import type { WorkforceRole } from "@/types/workforce";

export function useWorkforceSession(expectedRole: WorkforceRole) {
  const employeeId = useAuthStore((state) => state.profile?.employeeId ?? "");
  const profileRole = useAuthStore((state) => state.profile?.role ?? null);
  const storeToken = useAuthStore((state) => state.token);
  const storeMustChangePassword = useAuthStore((state) => state.mustChangePassword);

  return useMemo(() => {
    const session = readSessionCookies();
    const sessionToken = storeToken || session.token;
    const sessionRole = profileRole ?? session.role;
    const mustChangePassword = storeMustChangePassword || session.mustChangePassword;

    return {
      token: sessionToken,
      employeeId,
      mustChangePassword,
      ready: Boolean(sessionToken && sessionRole === expectedRole && !mustChangePassword),
    };
  }, [employeeId, expectedRole, profileRole, storeMustChangePassword, storeToken]);
}
