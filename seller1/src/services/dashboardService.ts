import { apiRequest } from "./apiClient";

export const dashboardService = {
  getDashboardStats: async ({ token, signal }: { token: string; signal?: AbortSignal }) => {
    return apiRequest("/api/seller/dashboard/stats", {
      method: "GET",
      token,
      signal
    });
  }
};
