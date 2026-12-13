import { create } from "zustand";

import type {
  ServiceBookingDetail,
  ServiceBookingStatus,
  ServiceCompletionPayload,
  ServiceDashboardStats,
  ServiceNotification,
  ServicePagination,
  ServicePerformanceStats
} from "@/types/serviceExecution";
import {
  completeServiceWithOtp,
  fetchServiceBooking,
  fetchServiceBookings,
  fetchServiceDashboard,
  fetchServiceNotifications,
  fetchServicePerformance,
  requestServiceCompletionOtp,
  updateServiceBookingStatus,
  uploadServiceCompletionProof,
  updateServiceLocation
} from "@/services/serviceExecution";
import type { OtpRequestResult } from "@/types/workforce";
import { registerSessionResetter } from "@/store/authStore";

interface ServiceFilters {
  status: string;
  categories: string[];
  subcategories: string[];
  search: string;
}

interface FetchOptions {
  force?: boolean;
  signal?: AbortSignal;
}

type SliceKey = "dashboard" | "bookings" | "history" | "notifications" | "performance";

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
let inFlightPerformance: Promise<void> | null = null;
let activeBookingsController: AbortController | null = null;
const inFlightBookingsById = new Map<string, Promise<void>>();

interface ServiceExecutionState {
  bookings: ServiceBookingDetail[];
  historyBookings: ServiceBookingDetail[];
  activeBooking: ServiceBookingDetail | null;
  dashboard: ServiceDashboardStats | null;
  notifications: ServiceNotification[];
  performance: ServicePerformanceStats | null;
  pagination: ServicePagination;
  filters: ServiceFilters;
  lastBookingsQueryKey: string | null;
  lastFetched: Partial<Record<SliceKey, number>>;
  status: "idle" | "loading" | "ready" | "error";
  actionBusy: boolean;
  otpBusy: boolean;
  error: string | null;
  otpError: string | null;
  setFilters: (filters: Partial<ServiceFilters>) => void;
  setPage: (page: number) => void;
  setLimit: (limit: number) => void;
  fetchDashboard: (options?: FetchOptions) => Promise<void>;
  fetchBookings: (options?: FetchOptions) => Promise<void>;
  fetchHistoryBookings: (options?: FetchOptions) => Promise<void>;
  fetchBooking: (bookingId: string, options?: FetchOptions) => Promise<void>;
  updateBookingStatus: (bookingId: string, payload: { status: ServiceBookingStatus; otp?: string; note?: string; internalNote?: string }) => Promise<void>;
  requestCompletionOtp: (bookingId: string) => Promise<OtpRequestResult>;
  completeWithOtp: (
    bookingId: string,
    payload: { otp: string; notes?: string; beforeImages?: string[]; afterImages?: string[]; signatureName?: string }
  ) => Promise<void>;
  uploadCompletionProof: (bookingId: string, payload: ServiceCompletionPayload) => Promise<void>;
  updateLocation: (payload: { bookingId: string; latitude: number; longitude: number; accuracy?: number }) => Promise<void>;
  fetchNotifications: (options?: FetchOptions) => Promise<void>;
  fetchPerformance: (options?: FetchOptions) => Promise<void>;
  reset: () => void;
}

function syncBooking(
  list: ServiceBookingDetail[],
  partialBooking: Partial<ServiceBookingDetail> & { bookingId: string },
  timeline?: ServiceBookingDetail["timeline"]
) {
  return list.map((booking) =>
    booking.bookingId === partialBooking.bookingId
      ? {
          ...booking,
          ...partialBooking,
          timeline: timeline ?? partialBooking.timeline ?? booking.timeline,
        }
      : booking
  );
}

function mergeActiveBooking(
  current: ServiceBookingDetail | null,
  partialBooking: Partial<ServiceBookingDetail> & { bookingId: string },
  timeline?: ServiceBookingDetail["timeline"]
): ServiceBookingDetail | null {
  if (!current || current.bookingId !== partialBooking.bookingId) {
    return "serviceName" in partialBooking && "completionProof" in partialBooking
      ? (partialBooking as ServiceBookingDetail)
      : current;
  }

  return {
    ...current,
    ...partialBooking,
    timeline: timeline ?? partialBooking.timeline ?? current.timeline,
  };
}

const initialPagination: ServicePagination = { page: 1, limit: 10, total: 0, totalPages: 1 };
const initialFilters: ServiceFilters = { status: "", categories: [], subcategories: [], search: "" };

export const useServiceExecutionStore = create<ServiceExecutionState>((set, get) => ({
  bookings: [],
  historyBookings: [],
  activeBooking: null,
  dashboard: null,
  notifications: [],
  performance: null,
  pagination: initialPagination,
  filters: initialFilters,
  lastBookingsQueryKey: null,
  lastFetched: {},
  status: "idle",
  actionBusy: false,
  otpBusy: false,
  error: null,
  otpError: null,
  setFilters: (filters) =>
    set((state) => ({
      filters: { ...state.filters, ...filters },
      pagination: { ...state.pagination, page: 1 }
    })),
  setPage: (page) => set((state) => ({ pagination: { ...state.pagination, page } })),
  setLimit: (limit) => set((state) => ({ pagination: { ...state.pagination, page: 1, limit } })),
  fetchDashboard: async (options) => {
    if (isFresh(get().lastFetched, "dashboard", options?.force) && get().dashboard) {
      return;
    }
    if (inFlightDashboard && !options?.force) {
      return inFlightDashboard;
    }

    set({ status: "loading" });
    inFlightDashboard = (async () => {
      try {
        const response = await fetchServiceDashboard(options?.signal);
        set((state) => ({
          dashboard: response.data.stats,
          bookings: response.data.activeBookings,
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
  fetchBookings: async (options) => {
    const { filters, pagination, lastBookingsQueryKey, lastFetched } = get();
    const queryKey = `${filters.status}|${filters.categories.join(",")}|${filters.subcategories.join(",")}|${filters.search}|${pagination.page}|${pagination.limit}`;

    if (lastBookingsQueryKey === queryKey && isFresh(lastFetched, "bookings", options?.force)) {
      return;
    }

    if (activeBookingsController) {
      activeBookingsController.abort();
    }
    const controller = new AbortController();
    activeBookingsController = controller;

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
      const response = await fetchServiceBookings(
        {
          status: filters.status || undefined,
          categories: filters.categories,
          subcategories: filters.subcategories,
          search: filters.search || undefined,
          page: pagination.page,
          limit: pagination.limit
        },
        controller.signal
      );
      if (activeBookingsController === controller) {
        set((state) => ({
          bookings: response.data.bookings,
          pagination: response.data.pagination,
          lastBookingsQueryKey: queryKey,
          status: "ready",
          error: null,
          lastFetched: { ...state.lastFetched, bookings: Date.now() }
        }));
      }
    } catch (error) {
      if (!isAbortError(error) && activeBookingsController === controller) {
        set({ status: "error", error: error instanceof Error ? error.message : "Unable to load bookings" });
      }
    } finally {
      if (options?.signal) {
        options.signal.removeEventListener("abort", onExternalAbort);
      }
      if (activeBookingsController === controller) {
        activeBookingsController = null;
      }
    }
  },
  fetchHistoryBookings: async (options) => {
    if (isFresh(get().lastFetched, "history", options?.force) && get().historyBookings.length > 0) {
      return;
    }
    if (inFlightHistory && !options?.force) {
      return inFlightHistory;
    }

    set({ status: "loading" });
    inFlightHistory = (async () => {
      try {
        const response = await fetchServiceBookings(
          { page: 1, limit: 50 },
          options?.signal
        );
        set((state) => ({
          historyBookings: response.data.bookings,
          status: "ready",
          error: null,
          lastFetched: { ...state.lastFetched, history: Date.now() }
        }));
      } catch (error) {
        if (!isAbortError(error)) {
          set({ status: "error", error: error instanceof Error ? error.message : "Unable to load service history" });
        }
      } finally {
        inFlightHistory = null;
      }
    })();

    return inFlightHistory;
  },
  fetchBooking: async (bookingId, options) => {
    const existing = inFlightBookingsById.get(bookingId);
    if (existing && !options?.force) {
      return existing;
    }

    set({ status: "loading", error: null });
    const request = (async () => {
      try {
        const response = await fetchServiceBooking(bookingId, options?.signal);
        set({ activeBooking: response.data.booking, status: "ready", error: null });
      } catch (error) {
        if (!isAbortError(error)) {
          set({ status: "error", error: error instanceof Error ? error.message : "Unable to load booking" });
        }
      } finally {
        inFlightBookingsById.delete(bookingId);
      }
    })();

    inFlightBookingsById.set(bookingId, request);
    return request;
  },
  updateBookingStatus: async (bookingId, payload) => {
    set({ actionBusy: true, error: null, otpError: null });
    try {
      const response = await updateServiceBookingStatus(bookingId, payload);
      const { booking, timeline } = response.data;
      set((state) => ({
        activeBooking: mergeActiveBooking(state.activeBooking, booking, timeline),
        bookings: syncBooking(state.bookings, booking, timeline),
        historyBookings: syncBooking(state.historyBookings, booking, timeline),
        status: "ready",
        actionBusy: false,
        error: null,
        lastFetched: {
          ...state.lastFetched,
          dashboard: undefined,
          bookings: undefined,
          history: undefined,
          performance: undefined,
        }
      }));
      if (!("completionProof" in booking)) {
        void get().fetchBooking(bookingId, { force: true });
      }
    } catch (error) {
      set({
        actionBusy: false,
        error: error instanceof Error ? error.message : "Unable to update booking"
      });
    }
  },
  requestCompletionOtp: async (bookingId) => {
    set({ otpBusy: true, otpError: null, error: null });
    try {
      const response = await requestServiceCompletionOtp(bookingId);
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
          activeBooking:
            state.activeBooking && state.activeBooking.bookingId === bookingId
              ? { ...state.activeBooking, otpStatus: nextOtpStatus }
              : state.activeBooking,
          bookings: state.bookings.map((booking) =>
            booking.bookingId === bookingId ? { ...booking, otpStatus: nextOtpStatus } : booking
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
  completeWithOtp: async (bookingId, payload) => {
    set({ otpBusy: true, actionBusy: true, otpError: null, error: null });
    try {
      const response = await completeServiceWithOtp(bookingId, payload);
      const { booking, timeline } = response.data;
      set((state) => ({
        activeBooking: mergeActiveBooking(state.activeBooking, booking, timeline),
        bookings: syncBooking(state.bookings, booking, timeline),
        historyBookings: syncBooking(state.historyBookings, booking, timeline),
        status: "ready",
        actionBusy: false,
        otpBusy: false,
        error: null,
        otpError: null,
        lastFetched: {
          ...state.lastFetched,
          dashboard: undefined,
          bookings: undefined,
          history: undefined,
          performance: undefined,
        }
      }));
      if (!("completionProof" in booking)) {
        void get().fetchBooking(bookingId, { force: true });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to verify OTP and complete service";
      set({ actionBusy: false, otpBusy: false, otpError: message });
      throw error;
    }
  },
  uploadCompletionProof: async (bookingId, payload) => {
    set({ status: "loading", error: null });
    try {
      const response = await uploadServiceCompletionProof(bookingId, payload);
      const { booking, timeline } = response.data;
      set((state) => ({
        activeBooking: mergeActiveBooking(state.activeBooking, booking, timeline),
        bookings: syncBooking(state.bookings, booking, timeline),
        historyBookings: syncBooking(state.historyBookings, booking, timeline),
        status: "ready",
        error: null,
        lastFetched: {
          ...state.lastFetched,
          dashboard: undefined,
          bookings: undefined,
          history: undefined,
          performance: undefined,
        }
      }));
      if (!("completionProof" in booking)) {
        void get().fetchBooking(bookingId, { force: true });
      }
    } catch (error) {
      set({ status: "error", error: error instanceof Error ? error.message : "Unable to upload proof" });
    }
  },
  updateLocation: async (payload) => {
    try {
      await updateServiceLocation(payload);
    } catch (error) {
      set({ error: error instanceof Error ? error.message : "Unable to update location" });
    }
  },
  fetchNotifications: async (options) => {
    if (isFresh(get().lastFetched, "notifications", options?.force)) {
      return;
    }
    if (inFlightNotifications && !options?.force) {
      return inFlightNotifications;
    }

    inFlightNotifications = (async () => {
      try {
        const response = await fetchServiceNotifications(options?.signal);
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
  fetchPerformance: async (options) => {
    if (isFresh(get().lastFetched, "performance", options?.force) && get().performance) {
      return;
    }
    if (inFlightPerformance && !options?.force) {
      return inFlightPerformance;
    }

    inFlightPerformance = (async () => {
      try {
        const response = await fetchServicePerformance(options?.signal);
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
    if (activeBookingsController) {
      activeBookingsController.abort();
      activeBookingsController = null;
    }
    inFlightDashboard = null;
    inFlightHistory = null;
    inFlightNotifications = null;
    inFlightPerformance = null;
    inFlightBookingsById.clear();
    set({
      bookings: [],
      historyBookings: [],
      activeBooking: null,
      dashboard: null,
      notifications: [],
      performance: null,
      pagination: initialPagination,
      filters: initialFilters,
      lastBookingsQueryKey: null,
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
  useServiceExecutionStore.getState().reset();
});
