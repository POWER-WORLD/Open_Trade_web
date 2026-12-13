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
  completeDeliveryWithOtp,
  fetchDeliveryDashboard,
  fetchDeliveryEarnings,
  fetchDeliveryNotifications,
  fetchDeliveryOrder,
  fetchDeliveryOrders,
  fetchDeliveryPerformance,
  requestDeliveryCompletionOtp,
  updateDeliveryLocation,
  updateDeliveryStatus,
  uploadDeliveryProof
} from "@/services/delivery";
import type { OtpRequestResult } from "@/types/workforce";
import { registerSessionResetter } from "@/store/authStore";

interface DeliveryFilters {
  status: string;
  search: string;
}

interface FetchOptions {
  force?: boolean;
  signal?: AbortSignal;
}

type SliceKey = "dashboard" | "orders" | "history" | "notifications" | "earnings" | "performance";

const SLICE_TTL_MS = 30_000;

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

function isFresh(lastFetched: Partial<Record<SliceKey, number>>, key: SliceKey, force?: boolean): boolean {
  if (force) return false;
  const ts = lastFetched[key];
  return typeof ts === "number" && Date.now() - ts < SLICE_TTL_MS;
}

let inFlightDashboard: Promise<void> | null = null;
let inFlightHistory: Promise<void> | null = null;
let inFlightNotifications: Promise<void> | null = null;
let inFlightEarnings: Promise<void> | null = null;
let inFlightPerformance: Promise<void> | null = null;
let activeOrdersController: AbortController | null = null;
const inFlightOrdersById = new Map<string, Promise<void>>();

interface DeliveryState {
  orders: DeliveryOrderSummary[];
  historyOrders: DeliveryOrderSummary[];
  activeOrder: DeliveryOrderDetail | null;
  dashboard: DeliveryDashboardStats | null;
  performance: DeliveryPerformanceStats | null;
  notifications: DeliveryNotification[];
  earnings: { total: number; pendingCod: number; settlements: number } | null;
  pagination: DeliveryPagination | null;
  filters: DeliveryFilters;
  lastOrdersQueryKey: string | null;
  lastFetched: Partial<Record<SliceKey, number>>;
  status: "idle" | "loading" | "ready" | "error";
  actionBusy: boolean;
  otpBusy: boolean;
  error: string | null;
  otpError: string | null;
  setFilters: (filters: Partial<DeliveryFilters>) => void;
  setPage: (page: number) => void;
  setLimit: (limit: number) => void;
  fetchDashboard: (token: string, options?: FetchOptions) => Promise<void>;
  fetchOrders: (token: string, options?: FetchOptions) => Promise<void>;
  fetchHistoryOrders: (token: string, options?: FetchOptions) => Promise<void>;
  fetchOrder: (token: string, order_id: string, options?: FetchOptions) => Promise<void>;
  updateStatus: (token: string, order_id: string, payload: { status: string; otp?: string; notes?: string; codCollectedAmount?: number }) => Promise<void>;
  requestCompletionOtp: (token: string, order_id: string) => Promise<OtpRequestResult>;
  completeWithOtp: (
    token: string,
    order_id: string,
    payload: { otp: string; notes?: string; codCollectedAmount?: number; photoUrl?: string; signatureName?: string }
  ) => Promise<void>;
  uploadProof: (token: string, order_id: string, payload: { delivery_proof_image_url?: string; photoUrl?: string; otp?: string; signature_name?: string; signatureName?: string; note?: string }) => Promise<void>;
  updateLocation: (token: string, payload: { order_id?: string; latitude: number; longitude: number; accuracy?: number }) => Promise<void>;
  fetchNotifications: (token: string, options?: FetchOptions) => Promise<void>;
  fetchEarnings: (token: string, options?: FetchOptions) => Promise<void>;
  fetchPerformance: (token: string, options?: FetchOptions) => Promise<void>;
  reset: () => void;
}

const initialPagination: DeliveryPagination = { page: 1, limit: 10, total: 0, totalPages: 1 };
const initialFilters: DeliveryFilters = { status: "", search: "" };

export const useDeliveryStore = create<DeliveryState>((set, get) => ({
  orders: [],
  historyOrders: [],
  activeOrder: null,
  dashboard: null,
  performance: null,
  notifications: [],
  earnings: null,
  pagination: initialPagination,
  filters: initialFilters,
  lastOrdersQueryKey: null,
  lastFetched: {},
  status: "idle",
  actionBusy: false,
  otpBusy: false,
  error: null,
  otpError: null,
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
  fetchDashboard: async (token, options) => {
    if (isFresh(get().lastFetched, "dashboard", options?.force) && get().dashboard) {
      return;
    }
    if (inFlightDashboard && !options?.force) {
      return inFlightDashboard;
    }

    set({ status: "loading" });
    inFlightDashboard = (async () => {
      try {
        const response = await fetchDeliveryDashboard(token, options?.signal);
        set((state) => ({
          dashboard: response.data.stats,
          orders: response.data.activeOrders,
          status: "ready",
          error: null,
          lastFetched: { ...state.lastFetched, dashboard: Date.now() }
        }));
      } catch (error) {
        if (!isAbortError(error)) {
          set({ status: "error", error: error instanceof Error ? error.message : "Unable to load dashboard" });
        }
      } finally {
        inFlightDashboard = null;
      }
    })();

    return inFlightDashboard;
  },
  fetchOrders: async (token, options) => {
    const { filters, pagination, lastOrdersQueryKey, lastFetched } = get();
    const page = pagination?.page ?? 1;
    const limit = pagination?.limit ?? 10;
    const queryKey = `${filters.status}|${filters.search}|${page}|${limit}`;

    if (lastOrdersQueryKey === queryKey && isFresh(lastFetched, "orders", options?.force)) {
      return;
    }

    if (activeOrdersController) {
      activeOrdersController.abort();
    }
    const controller = new AbortController();
    activeOrdersController = controller;

    const onExternalAbort = () => controller.abort();
    if (options?.signal) {
      if (options.signal.aborted) {
        controller.abort();
      } else {
        options.signal.addEventListener("abort", onExternalAbort, { once: true });
      }
    }

    set({ status: "loading" });
    try {
      const response = await fetchDeliveryOrders(
        token,
        {
          status: filters.status || undefined,
          search: filters.search || undefined,
          page,
          limit
        },
        controller.signal
      );
      if (activeOrdersController === controller) {
        set((state) => ({
          orders: response.data.orders,
          pagination: response.data.pagination,
          lastOrdersQueryKey: queryKey,
          status: "ready",
          error: null,
          lastFetched: { ...state.lastFetched, orders: Date.now() }
        }));
      }
    } catch (error) {
      if (!isAbortError(error) && activeOrdersController === controller) {
        set({ status: "error", error: error instanceof Error ? error.message : "Unable to load orders" });
      }
    } finally {
      if (options?.signal) {
        options.signal.removeEventListener("abort", onExternalAbort);
      }
      if (activeOrdersController === controller) {
        activeOrdersController = null;
      }
    }
  },
  fetchHistoryOrders: async (token, options) => {
    if (isFresh(get().lastFetched, "history", options?.force) && get().historyOrders.length > 0) {
      return;
    }
    if (inFlightHistory && !options?.force) {
      return inFlightHistory;
    }

    set({ status: "loading" });
    inFlightHistory = (async () => {
      try {
        const response = await fetchDeliveryOrders(
          token,
          { page: 1, limit: 50 },
          options?.signal
        );
        set((state) => ({
          historyOrders: response.data.orders,
          status: "ready",
          error: null,
          lastFetched: { ...state.lastFetched, history: Date.now() }
        }));
      } catch (error) {
        if (!isAbortError(error)) {
          set({ status: "error", error: error instanceof Error ? error.message : "Unable to load delivery history" });
        }
      } finally {
        inFlightHistory = null;
      }
    })();

    return inFlightHistory;
  },
  fetchOrder: async (token, order_id, options) => {
    const existing = inFlightOrdersById.get(order_id);
    if (existing && !options?.force) {
      return existing;
    }

    set({ status: "loading", error: null });
    const request = (async () => {
      try {
        const response = await fetchDeliveryOrder(token, order_id, options?.signal);
        set({ activeOrder: response.data.order, status: "ready", error: null });
      } catch (error) {
        if (!isAbortError(error)) {
          set({ status: "error", error: error instanceof Error ? error.message : "Unable to load order" });
        }
      } finally {
        inFlightOrdersById.delete(order_id);
      }
    })();

    inFlightOrdersById.set(order_id, request);
    return request;
  },
  updateStatus: async (token, order_id, payload) => {
    set({ actionBusy: true, error: null, otpError: null });
    try {
      const response = await updateDeliveryStatus(token, order_id, payload);
      set((state) => ({
        activeOrder: response.data.order,
        orders: state.orders.map((order) =>
          order.order_id === response.data.order.order_id ? response.data.order : order
        ),
        historyOrders: state.historyOrders.map((order) =>
          order.order_id === response.data.order.order_id ? response.data.order : order
        ),
        status: "ready",
        actionBusy: false,
        error: null,
        lastFetched: {
          ...state.lastFetched,
          dashboard: undefined,
          orders: undefined,
          history: undefined,
          earnings: undefined,
          performance: undefined,
        }
      }));
    } catch (error) {
      set({
        actionBusy: false,
        error: error instanceof Error ? error.message : "Unable to update status"
      });
    }
  },
  requestCompletionOtp: async (token, order_id) => {
    set({ otpBusy: true, otpError: null, error: null });
    try {
      const response = await requestDeliveryCompletionOtp(token, order_id);
      const otpMeta = response.data;
      set((state) => {
        const nextOtpStatus = {
          required: true,
          dispatched: otpMeta.otpDispatched,
          sentAt: otpMeta.sentAt,
          expiresAt: otpMeta.expiresAt,
          verified: false,
          verifiedAt: null,
        };
        return {
          otpBusy: false,
          otpError: null,
          activeOrder:
            state.activeOrder && state.activeOrder.order_id === order_id
              ? { ...state.activeOrder, otpStatus: nextOtpStatus }
              : state.activeOrder,
          orders: state.orders.map((order) =>
            order.order_id === order_id ? { ...order, otpStatus: nextOtpStatus } : order
          ),
        };
      });
      return otpMeta;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to send completion OTP";
      set({ otpBusy: false, otpError: message });
      throw error;
    }
  },
  completeWithOtp: async (token, order_id, payload) => {
    set({ otpBusy: true, actionBusy: true, otpError: null, error: null });
    try {
      const response = await completeDeliveryWithOtp(token, order_id, payload);
      set((state) => ({
        activeOrder: response.data.order,
        orders: state.orders.map((order) =>
          order.order_id === response.data.order.order_id ? response.data.order : order
        ),
        historyOrders: state.historyOrders.map((order) =>
          order.order_id === response.data.order.order_id ? response.data.order : order
        ),
        status: "ready",
        actionBusy: false,
        otpBusy: false,
        error: null,
        otpError: null,
        lastFetched: {
          ...state.lastFetched,
          dashboard: undefined,
          orders: undefined,
          history: undefined,
          earnings: undefined,
          performance: undefined,
        }
      }));
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to verify OTP and complete delivery";
      set({ actionBusy: false, otpBusy: false, otpError: message });
      throw error;
    }
  },
  uploadProof: async (token, order_id, payload) => {
    set({ status: "loading", error: null });
    try {
      const response = await uploadDeliveryProof(token, order_id, payload);
      set((state) => ({
        activeOrder: response.data.order,
        orders: state.orders.map((order) =>
          order.order_id === response.data.order.order_id ? response.data.order : order
        ),
        historyOrders: state.historyOrders.map((order) =>
          order.order_id === response.data.order.order_id ? response.data.order : order
        ),
        status: "ready",
        error: null,
        lastFetched: {
          ...state.lastFetched,
          dashboard: undefined,
          orders: undefined,
          history: undefined,
          earnings: undefined,
          performance: undefined,
        }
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
  fetchNotifications: async (token, options) => {
    if (isFresh(get().lastFetched, "notifications", options?.force)) {
      return;
    }
    if (inFlightNotifications && !options?.force) {
      return inFlightNotifications;
    }

    inFlightNotifications = (async () => {
      try {
        const response = await fetchDeliveryNotifications(token, options?.signal);
        set((state) => ({
          notifications: response.data.notifications,
          lastFetched: { ...state.lastFetched, notifications: Date.now() }
        }));
      } catch (error) {
        if (!isAbortError(error)) {
          set({ error: error instanceof Error ? error.message : "Unable to load notifications" });
        }
      } finally {
        inFlightNotifications = null;
      }
    })();

    return inFlightNotifications;
  },
  fetchEarnings: async (token, options) => {
    if (isFresh(get().lastFetched, "earnings", options?.force) && get().earnings) {
      return;
    }
    if (inFlightEarnings && !options?.force) {
      return inFlightEarnings;
    }

    inFlightEarnings = (async () => {
      try {
        const response = await fetchDeliveryEarnings(token, options?.signal);
        set((state) => ({
          earnings: response.data,
          lastFetched: { ...state.lastFetched, earnings: Date.now() }
        }));
      } catch (error) {
        if (!isAbortError(error)) {
          set({ error: error instanceof Error ? error.message : "Unable to load earnings" });
        }
      } finally {
        inFlightEarnings = null;
      }
    })();

    return inFlightEarnings;
  },
  fetchPerformance: async (token, options) => {
    if (isFresh(get().lastFetched, "performance", options?.force) && get().performance) {
      return;
    }
    if (inFlightPerformance && !options?.force) {
      return inFlightPerformance;
    }

    inFlightPerformance = (async () => {
      try {
        const response = await fetchDeliveryPerformance(token, options?.signal);
        set((state) => ({
          performance: response.data.performance,
          lastFetched: { ...state.lastFetched, performance: Date.now() }
        }));
      } catch (error) {
        if (!isAbortError(error)) {
          set({ error: error instanceof Error ? error.message : "Unable to load performance" });
        }
      } finally {
        inFlightPerformance = null;
      }
    })();

    return inFlightPerformance;
  },
  reset: () => {
    if (activeOrdersController) {
      activeOrdersController.abort();
      activeOrdersController = null;
    }
    inFlightDashboard = null;
    inFlightHistory = null;
    inFlightNotifications = null;
    inFlightEarnings = null;
    inFlightPerformance = null;
    inFlightOrdersById.clear();
    set({
      orders: [],
      historyOrders: [],
      activeOrder: null,
      dashboard: null,
      performance: null,
      notifications: [],
      earnings: null,
      pagination: initialPagination,
      filters: initialFilters,
      lastOrdersQueryKey: null,
      lastFetched: {},
      status: "idle",
      actionBusy: false,
      otpBusy: false,
      error: null,
      otpError: null,
    });
  },
}));

registerSessionResetter(() => {
  useDeliveryStore.getState().reset();
});
