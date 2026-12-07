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
  const workerId = user.employee_id || user.deliver_agent_id || user.executor_id || "";

  return {
    token: response.data.token,
    profile: {
      id: workerId,
      employeeId: workerId,
      name: user.name,
      email: user.email,
      shop_id: user.shop_id ?? null,
      shop_name: user.shop_name ?? null,
      role: fromApiRole(user.role),
      status: user.status
    }
  };
}
