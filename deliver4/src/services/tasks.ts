import type { OpsRole } from "@/types/auth";
import { apiRequest } from "@/services/http";

type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T;
  error: unknown;
};

export async function fetchTasks(role: OpsRole, employeeId: string, token: string) {
  const route =
    role === "delivery-agent"
      ? `/delivery/orders/${employeeId}`
      : `/operator/bookings/${employeeId}`;

  return apiRequest<ApiResponse<Record<string, unknown>>>(route, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });
}
