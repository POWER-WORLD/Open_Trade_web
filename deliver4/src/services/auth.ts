import type { ApiLoginResponse, AuthSession, LoginPayload } from "@/types/auth";
import { apiRequest } from "@/services/http";
import { fromApiRole, toApiRole } from "@/features/auth/roles";

export async function login(payload: LoginPayload): Promise<AuthSession> {
  const isDelivery = payload.role === "delivery-agent";
  const endpoint = isDelivery ? "/delivery/login" : "/executor/login";
  const body = isDelivery
    ? {
        employee_id: payload.employeeId,
        password: payload.password
      }
    : {
        role: toApiRole(payload.role),
        employee_id: payload.employeeId,
        password: payload.password
      };

  const response = await apiRequest<ApiLoginResponse>(endpoint, {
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
      status: "active"
    }
  };
}
