import { create } from "zustand";

import type {
  DeliveryDashboardStats,
  DeliveryNotification,
  DeliveryOrderDetail,
  DeliveryOrderSummary,
  DeliveryPagination,
  DeliveryPerformanceStats
} from "@/types/delivery";
import {
  fetchDeliveryDashboard,
  fetchDeliveryEarnings,
  fetchDeliveryNotifications,
  fetchDeliveryOrder,
  fetchDeliveryOrders,
  fetchDeliveryPerformance,
  updateDeliveryLocation,
  updateDeliveryStatus,
  uploadDeliveryProof
} from "@/services/delivery";

interface DeliveryFilters {
  status: string;
  search: string;
}

interface DeliveryState {
  orders: DeliveryOrderSummary[];
  activeOrder: DeliveryOrderDetail | null;
  dashboard: DeliveryDashboardStats | null;
  performance: DeliveryPerformanceStats | null;
  notifications: DeliveryNotification[];
  earnings: { total: number; pendingCod: number; settlements: number } | null;
  pagination: DeliveryPagination | null;
  filters: DeliveryFilters;
  status: "idle" | "loading" | "ready" | "error";
  error: string | null;
  setFilters: (filters: Partial<DeliveryFilters>) => void;
  setPage: (page: number) => void;
  setLimit: (limit: number) => void;
  fetchDashboard: (token: string) => Promise<void>;
  fetchOrders: (token: string) => Promise<void>;
  fetchOrder: (token: string, order_id: string) => Promise<void>;
  updateStatus: (token: string, order_id: string, payload: { status: string; otp?: string; notes?: string; codCollectedAmount?: number }) => Promise<void>;
  uploadProof: (token: string, order_id: string, payload: { delivery_proof_image_url?: string; photoUrl?: string; otp?: string; signature_name?: string; signatureName?: string; note?: string }) => Promise<void>;
  updateLocation: (token: string, payload: { order_id?: string; latitude: number; longitude: number; accuracy?: number }) => Promise<void>;
  fetchNotifications: (token: string) => Promise<void>;
  fetchEarnings: (token: string) => Promise<void>;
  fetchPerformance: (token: string) => Promise<void>;
}

export const useDeliveryStore = create<DeliveryState>((set, get) => ({
  orders: [],
  activeOrder: null,
  dashboard: null,
  performance: null,
  notifications: [],
  earnings: null,
  pagination: { page: 1, limit: 10, total: 0, totalPages: 1 },
  filters: { status: "", search: "" },
  status: "idle",
  error: null,
  setFilters: (filters) =>
    set((state) => ({
      filters: { ...state.filters, ...filters },
      pagination: {
        page: 1,
        limit: state.pagination?.limit ?? 10,
        total: state.pagination?.total ?? 0,
        totalPages: state.pagination?.totalPages ?? 1,
      },
    })),
  setPage: (page) => set((state) => ({
    pagination: {
      page,
      limit: state.pagination?.limit ?? 10,
      total: state.pagination?.total ?? 0,
      totalPages: state.pagination?.totalPages ?? 1
    }
  })),
  setLimit: (limit) => set((state) => ({
    pagination: {
      page: 1,
      limit,
      total: state.pagination?.total ?? 0,
      totalPages: state.pagination?.totalPages ?? 1
    }
  })),
  fetchDashboard: async (token) => {
    set({ status: "loading" });
    try {
      const response = await fetchDeliveryDashboard(token);
      set({ dashboard: response.data.stats, orders: response.data.activeOrders, status: "ready", error: null });
    } catch (error) {
      set({ status: "error", error: error instanceof Error ? error.message : "Unable to load dashboard" });
    }
  },
  fetchOrders: async (token) => {
    const { filters, pagination } = get();
    set({ status: "loading" });
    try {
      const response = await fetchDeliveryOrders(token, {
        status: filters.status || undefined,
        search: filters.search || undefined,
        page: pagination?.page ?? 1,
        limit: pagination?.limit ?? 10
      });
      set({ orders: response.data.orders, pagination: response.data.pagination, status: "ready", error: null });
    } catch (error) {
      set({ status: "error", error: error instanceof Error ? error.message : "Unable to load orders" });
    }
  },
  fetchOrder: async (token, order_id) => {
    set({ status: "loading" });
    try {
      const response = await fetchDeliveryOrder(token, order_id);
      set({ activeOrder: response.data.order, status: "ready", error: null });
    } catch (error) {
      set({ status: "error", error: error instanceof Error ? error.message : "Unable to load order" });
    }
  },
  updateStatus: async (token, order_id, payload) => {
    set({ status: "loading" });
    try {
      const response = await updateDeliveryStatus(token, order_id, payload);
      set((state) => ({
        activeOrder: response.data.order,
        orders: state.orders.map((order) =>
          order.order_id === response.data.order.order_id ? response.data.order : order
        ),
        status: "ready"
      }));
    } catch (error) {
      set({ status: "error", error: error instanceof Error ? error.message : "Unable to update status" });
    }
  },
  uploadProof: async (token, order_id, payload) => {
    set({ status: "loading" });
    try {
      const response = await uploadDeliveryProof(token, order_id, payload);
      set((state) => ({
        activeOrder: response.data.order,
        orders: state.orders.map((order) =>
          order.order_id === response.data.order.order_id ? response.data.order : order
        ),
        status: "ready"
      }));
    } catch (error) {
      set({ status: "error", error: error instanceof Error ? error.message : "Unable to upload proof" });
    }
  },
  updateLocation: async (token, payload) => {
    try {
      await updateDeliveryLocation(token, payload);
    } catch (error) {
      set({ error: error instanceof Error ? error.message : "Unable to update location" });
    }
  },
  fetchNotifications: async (token) => {
    try {
      const response = await fetchDeliveryNotifications(token);
      set({ notifications: response.data.notifications });
    } catch (error) {
      set({ error: error instanceof Error ? error.message : "Unable to load notifications" });
    }
  },
  fetchEarnings: async (token) => {
    try {
      const response = await fetchDeliveryEarnings(token);
      set({ earnings: response.data });
    } catch (error) {
      set({ error: error instanceof Error ? error.message : "Unable to load earnings" });
    }
  },
  fetchPerformance: async (token) => {
    try {
      const response = await fetchDeliveryPerformance(token);
      set({ performance: response.data.performance });
    } catch (error) {
      set({ error: error instanceof Error ? error.message : "Unable to load performance" });
    }
  }
}));
