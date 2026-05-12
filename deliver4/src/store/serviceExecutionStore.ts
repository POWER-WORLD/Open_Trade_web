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
  fetchServiceBooking,
  fetchServiceBookings,
  fetchServiceDashboard,
  fetchServiceNotifications,
  fetchServicePerformance,
  updateServiceBookingStatus,
  uploadServiceCompletionProof,
  updateServiceLocation
} from "@/services/serviceExecution";

interface ServiceFilters {
  status: string;
  category: string;
  search: string;
}

interface ServiceExecutionState {
  bookings: ServiceBookingDetail[];
  activeBooking: ServiceBookingDetail | null;
  dashboard: ServiceDashboardStats | null;
  notifications: ServiceNotification[];
  performance: ServicePerformanceStats | null;
  pagination: ServicePagination;
  filters: ServiceFilters;
  status: "idle" | "loading" | "ready" | "error";
  error: string | null;
  setFilters: (filters: Partial<ServiceFilters>) => void;
  setPage: (page: number) => void;
  setLimit: (limit: number) => void;
  fetchDashboard: () => Promise<void>;
  fetchBookings: () => Promise<void>;
  fetchBooking: (bookingId: string) => Promise<void>;
  updateBookingStatus: (bookingId: string, payload: { status: ServiceBookingStatus; otp?: string; note?: string; internalNote?: string }) => Promise<void>;
  uploadCompletionProof: (bookingId: string, payload: ServiceCompletionPayload) => Promise<void>;
  updateLocation: (payload: { bookingId: string; latitude: number; longitude: number; accuracy?: number }) => Promise<void>;
  fetchNotifications: () => Promise<void>;
  fetchPerformance: () => Promise<void>;
}

function syncBooking(list: ServiceBookingDetail[], nextBooking: ServiceBookingDetail) {
  return list.map((booking) => (booking.bookingId === nextBooking.bookingId ? nextBooking : booking));
}

export const useServiceExecutionStore = create<ServiceExecutionState>((set, get) => ({
  bookings: [],
  activeBooking: null,
  dashboard: null,
  notifications: [],
  performance: null,
  pagination: { page: 1, limit: 10, total: 0, totalPages: 1 },
  filters: { status: "", category: "All Categories", search: "" },
  status: "idle",
  error: null,
  setFilters: (filters) =>
    set((state) => ({
      filters: { ...state.filters, ...filters },
      pagination: { ...state.pagination, page: 1 }
    })),
  setPage: (page) => set((state) => ({ pagination: { ...state.pagination, page } })),
  setLimit: (limit) => set((state) => ({ pagination: { ...state.pagination, page: 1, limit } })),
  fetchDashboard: async () => {
    set({ status: "loading" });
    try {
      const response = await fetchServiceDashboard();
      set({ dashboard: response.data.stats, bookings: response.data.activeBookings, status: "ready", error: null });
    } catch (error) {
      set({ status: "error", error: error instanceof Error ? error.message : "Unable to load dashboard" });
    }
  },
  fetchBookings: async () => {
    const { filters, pagination } = get();
    set({ status: "loading" });
    try {
      const response = await fetchServiceBookings({
        status: filters.status || undefined,
        category: filters.category,
        search: filters.search || undefined,
        page: pagination.page,
        limit: pagination.limit
      });
      set({ bookings: response.data.bookings, pagination: response.data.pagination, status: "ready", error: null });
    } catch (error) {
      set({ status: "error", error: error instanceof Error ? error.message : "Unable to load bookings" });
    }
  },
  fetchBooking: async (bookingId) => {
    set({ status: "loading" });
    try {
      const response = await fetchServiceBooking(bookingId);
      set({ activeBooking: response.data.booking, status: "ready", error: null });
    } catch (error) {
      set({ status: "error", error: error instanceof Error ? error.message : "Unable to load booking" });
    }
  },
  updateBookingStatus: async (bookingId, payload) => {
    set({ status: "loading" });
    try {
      const response = await updateServiceBookingStatus(bookingId, payload);
      set((state) => ({
        activeBooking: response.data.booking,
        bookings: syncBooking(state.bookings, response.data.booking),
        status: "ready",
        error: null
      }));
    } catch (error) {
      set({ status: "error", error: error instanceof Error ? error.message : "Unable to update booking" });
    }
  },
  uploadCompletionProof: async (bookingId, payload) => {
    set({ status: "loading" });
    try {
      const response = await uploadServiceCompletionProof(bookingId, payload);
      set((state) => ({
        activeBooking: response.data.booking,
        bookings: syncBooking(state.bookings, response.data.booking),
        status: "ready",
        error: null
      }));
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
  fetchNotifications: async () => {
    try {
      const response = await fetchServiceNotifications();
      set({ notifications: response.data.notifications });
    } catch (error) {
      set({ error: error instanceof Error ? error.message : "Unable to load notifications" });
    }
  },
  fetchPerformance: async () => {
    try {
      const response = await fetchServicePerformance();
      set({ performance: response.data.performance });
    } catch (error) {
      set({ error: error instanceof Error ? error.message : "Unable to load performance" });
    }
  }
}));
