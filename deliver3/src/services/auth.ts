import type { ApiLoginResponse, AuthSession, LoginPayload } from "@/types/auth";
import { apiRequest } from "@/services/http";
import { fromApiRole, toApiRole } from "@/features/auth/roles";

export async function login(payload: LoginPayload): Promise<AuthSession> {
  const identifier = payload.employeeId.trim();
  const body = {
    ...(payload.role ? { role: toApiRole(payload.role) } : {}),
    ...(identifier.includes("@") ? { email: identifier } : { employee_id: identifier }),
    password: payload.password
  };

  const response = await apiRequest<ApiLoginResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify(body)
  });

  const user = response.data.user;

  return {
    token: response.data.token,
    profile: {
      id: user.employee_id,
      employeeId: user.employee_id,
      name: user.name,
      role: fromApiRole(user.role),
      status: user.status
    }
  };
}
