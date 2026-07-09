import { apiRequest } from "./apiClient";

export const dashboardService = {
  getDashboardStats: async ({ token }: { token: string }) => {
    return apiRequest("/api/seller/dashboard/stats", {
      method: "GET",
      token
    });
  }
};
