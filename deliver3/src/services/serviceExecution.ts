import { getServiceBookingById, getServiceBookingSummaries, serviceNotifications, servicePerformanceStats } from "@/features/service-execution/data";
import { ApiError, apiRequest } from "@/services/http";
import { normalizeCategories, normalizeSubcategories, normalizeTaxonomyValues } from "@/lib/taxonomy";
import { normalizeOtpRequestResult, normalizeOtpStatus } from "@/lib/workforceNormalizers";
import { readSessionCookies } from "@/lib/session";
import type { OtpRequestResult } from "@/types/workforce";

function normalizeBooking<T extends Partial<ServiceBookingDetail>>(booking: T): T {
  const otpStatus = normalizeOtpStatus(booking);
  return otpStatus ? { ...booking, otpStatus } : booking;
}
import type {
  ServiceBookingDetail,
  ServiceBookingStatus,
  ServiceCompletionPayload,
  ServiceDashboardStats,
  ServiceNotification,
  ServicePagination,
  ServicePerformanceStats
} from "@/types/serviceExecution";

type BookingUpdatePayload = {
  status: ServiceBookingStatus;
  otp?: string;
  note?: string;
  internalNote?: string;
};

type ApiSlice<T> = {
  data: T;
};

const ENABLE_MOCK_FALLBACK = process.env.NEXT_PUBLIC_ENABLE_MOCK_FALLBACK === "true";

function shouldUseMockFallback(error: unknown): boolean {
  return ENABLE_MOCK_FALLBACK && !(error instanceof ApiError);
}

function getSessionToken() {
  return readSessionCookies().token;
}

function cloneBooking(booking: ServiceBookingDetail): ServiceBookingDetail {
  return {
    ...booking,
    categories: normalizeCategories(booking.categories),
    subcategories: normalizeSubcategories(booking.subcategories),
    serviceAddress: { ...booking.serviceAddress },
    appointmentWindow: { ...booking.appointmentWindow },
    liveTracking: { ...booking.liveTracking },
    timeline: booking.timeline.map((step) => ({ ...step })),
    workSession: { ...booking.workSession },
    completionProof: {
      ...booking.completionProof,
      beforeImages: [...booking.completionProof.beforeImages],
      afterImages: [...booking.completionProof.afterImages]
    }
  };
}

function buildStats(): ServiceDashboardStats {
  const bookings = getServiceBookingSummaries();
  return {
    todayBookings: bookings.length,
    pendingBookings: bookings.filter((booking) => ["booked", "confirmed", "assigned"].includes(booking.status)).length,
    activeServices: bookings.filter((booking) => ["accepted", "on_the_way", "reached_location", "service_started", "in_progress", "paused"].includes(booking.status)).length,
    completedServices: bookings.filter((booking) => booking.status === "completed").length,
    earningsToday: 245.5,
    customerRating: 4.9,
    completionRate: 96,
    averageCompletionMinutes: 54
  };
}

function buildPagination(total: number, page = 1, limit = 10): ServicePagination {
  return {
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit))
  };
}

function filterBookings(params: { status?: string; categories?: string[]; subcategories?: string[]; search?: string }) {
  const categoriesFilter = normalizeTaxonomyValues(params.categories).filter((item) => item !== "All Categories");
  const subcategoriesFilter = normalizeTaxonomyValues(params.subcategories);

  return getServiceBookingSummaries().filter((booking) => {
    const matchesStatus = !params.status || booking.status === params.status;
    const matchesCategories =
      categoriesFilter.length === 0 || booking.categories.some((item) => categoriesFilter.includes(item));
    const matchesSubcategories =
      subcategoriesFilter.length === 0 || booking.subcategories.some((item) => subcategoriesFilter.includes(item));
    const searchValue = `${booking.bookingId} ${booking.customerName} ${booking.serviceName} ${booking.customerAddress}`.toLowerCase();
    const matchesSearch = !params.search || searchValue.includes(params.search.toLowerCase());
    return matchesStatus && matchesCategories && matchesSubcategories && matchesSearch;
  });
}

export async function fetchServiceDashboard(
  signal?: AbortSignal
): Promise<ApiSlice<{ stats: ServiceDashboardStats; activeBookings: ServiceBookingDetail[] }>> {
  const token = getSessionToken();

  if (!token) {
    if (ENABLE_MOCK_FALLBACK) {
      return {
        data: {
          stats: buildStats(),
          activeBookings: getServiceBookingSummaries()
            .filter((booking) => booking.status !== "completed" && booking.status !== "cancelled")
            .slice(0, 3)
            .map((booking) => getServiceBookingById(booking.bookingId))
            .filter((booking): booking is ServiceBookingDetail => Boolean(booking))
        }
      };
    }
    throw new ApiError("Authentication required", 401);
  }

  try {
    return await apiRequest<ApiSlice<{ stats: ServiceDashboardStats; activeBookings: ServiceBookingDetail[] }>>(
      "/executor/dashboard",
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
        signal,
      }
    );
  } catch (error) {
    if (shouldUseMockFallback(error)) {
      return {
        data: {
          stats: buildStats(),
          activeBookings: getServiceBookingSummaries()
            .filter((booking) => booking.status !== "completed" && booking.status !== "cancelled")
            .slice(0, 3)
            .map((booking) => getServiceBookingById(booking.bookingId))
            .filter((booking): booking is ServiceBookingDetail => Boolean(booking))
        }
      };
    }
    throw error;
  }
}

export async function fetchServiceBookings(
  params: { status?: string; categories?: string[]; subcategories?: string[]; search?: string; page?: number; limit?: number },
  signal?: AbortSignal
) {
  const token = getSessionToken();
  const page = params.page ?? 1;
  const limit = params.limit ?? 10;

  if (!token) {
    if (ENABLE_MOCK_FALLBACK) {
      const filtered = filterBookings(params);
      const start = (page - 1) * limit;
      const bookings = filtered
        .slice(start, start + limit)
        .map((summary) => getServiceBookingById(summary.bookingId))
        .filter((booking): booking is ServiceBookingDetail => Boolean(booking));

      return {
        data: {
          bookings,
          pagination: buildPagination(filtered.length, page, limit)
        }
      };
    }
    throw new ApiError("Authentication required", 401);
  }

  const query = new URLSearchParams();
  if (params.status) query.set("status", params.status);
  const categoriesParam = normalizeTaxonomyValues(params.categories).filter((item) => item !== "All Categories");
  if (categoriesParam.length > 0) query.set("categories", categoriesParam.join(","));
  const subcategoriesParam = normalizeTaxonomyValues(params.subcategories);
  if (subcategoriesParam.length > 0) query.set("subcategories", subcategoriesParam.join(","));
  if (params.search) query.set("search", params.search);
  query.set("page", String(page));
  query.set("limit", String(limit));

  try {
    const response = await apiRequest<ApiSlice<{ bookings: ServiceBookingDetail[]; pagination: ServicePagination }>>(
      `/executor/bookings?${query.toString()}`,
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
        signal,
      }
    );
    return {
      data: {
        ...response.data,
        bookings: Array.isArray(response.data.bookings)
          ? response.data.bookings.map((booking) => normalizeBooking(booking))
          : [],
      },
    };
  } catch (error) {
    if (shouldUseMockFallback(error)) {
      const filtered = filterBookings(params);
      const start = (page - 1) * limit;
      const bookings = filtered
        .slice(start, start + limit)
        .map((summary) => getServiceBookingById(summary.bookingId))
        .filter((booking): booking is ServiceBookingDetail => Boolean(booking));

      return {
        data: {
          bookings,
          pagination: buildPagination(filtered.length, page, limit)
        }
      };
    }
    throw error;
  }
}

export async function fetchServiceBooking(bookingId: string, signal?: AbortSignal) {
  const token = getSessionToken();

  if (!token) {
    if (ENABLE_MOCK_FALLBACK) {
      const booking = getServiceBookingById(bookingId);
      return {
        data: {
          booking: booking ? cloneBooking(booking) : null
        }
      };
    }
    throw new ApiError("Authentication required", 401);
  }

  try {
    const response = await apiRequest<ApiSlice<{ booking: ServiceBookingDetail | null }>>(
      `/executor/bookings/${encodeURIComponent(bookingId)}`,
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
        signal,
      }
    );
    return {
      data: {
        booking: response.data.booking ? normalizeBooking(response.data.booking) : null,
      },
    };
  } catch (error) {
    if (shouldUseMockFallback(error)) {
      const booking = getServiceBookingById(bookingId);
      return {
        data: {
          booking: booking ? cloneBooking(booking) : null
        }
      };
    }
    throw error;
  }
}

export async function updateServiceBookingStatus(bookingId: string, payload: BookingUpdatePayload) {
  const token = getSessionToken();

  if (!token) {
    if (ENABLE_MOCK_FALLBACK) {
      const booking = getServiceBookingById(bookingId);
      if (!booking) {
        throw new ApiError("Booking not found", 404);
      }

      const next = cloneBooking(booking);
      next.status = payload.status;
      next.updatedAt = new Date().toISOString();
      next.timeline = next.timeline.map((step) => {
        if (step.status === payload.status) {
          return { ...step, completed: true, timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) };
        }
        return step;
      });

      if (payload.status === "accepted" && !next.workSession.startTime) {
        next.workSession.startTime = new Date().toISOString();
      }
      if (payload.status === "paused") {
        next.workSession.pauseTime = new Date().toISOString();
        next.workSession.isActive = false;
      }
      if (payload.status === "in_progress") {
        next.workSession.resumeTime = new Date().toISOString();
        next.workSession.isActive = true;
      }
      if (payload.status === "completed") {
        next.workSession.completionTime = new Date().toISOString();
        next.workSession.isActive = false;
        next.completionProof.otpConfirmed = Boolean(payload.otp);
      }
      if (payload.note) {
        next.completionProof.note = payload.note;
      }
      if (payload.internalNote) {
        next.internalNotes = payload.internalNote;
      }

      return { data: { booking: next } };
    }
    throw new ApiError("Authentication required", 401);
  }

  const response = await apiRequest<ApiSlice<{ booking: Partial<ServiceBookingDetail> & { bookingId: string }; timeline?: ServiceBookingDetail["timeline"] }>>(
    `/executor/bookings/${encodeURIComponent(bookingId)}/status`,
    {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload)
    }
  );
  return {
    data: {
      ...response.data,
      booking: normalizeBooking(response.data.booking),
    },
  };
}

export async function requestServiceCompletionOtp(
  bookingId: string
): Promise<{ success?: boolean; message?: string; data: OtpRequestResult }> {
  const token = getSessionToken();
  if (!token) {
    throw new ApiError("Authentication required", 401);
  }

  const response = await apiRequest<{ success?: boolean; message?: string; data: Record<string, unknown> }>(
    `/executor/bookings/${encodeURIComponent(bookingId)}/otp/request`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({}),
    }
  );

  return {
    ...response,
    data: normalizeOtpRequestResult(response.data),
  };
}

export async function completeServiceWithOtp(
  bookingId: string,
  payload: {
    otp: string;
    notes?: string;
    beforeImages?: string[];
    afterImages?: string[];
    signatureName?: string;
  }
) {
  const token = getSessionToken();
  if (!token) {
    throw new ApiError("Authentication required", 401);
  }

  const response = await apiRequest<ApiSlice<{ booking: Partial<ServiceBookingDetail> & { bookingId: string }; timeline?: ServiceBookingDetail["timeline"] }>>(
    `/executor/bookings/${encodeURIComponent(bookingId)}/complete`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        otp: payload.otp.trim(),
        notes: payload.notes,
        beforeImages: payload.beforeImages,
        afterImages: payload.afterImages,
        signatureName: payload.signatureName,
      }),
    }
  );

  return {
    data: {
      ...response.data,
      booking: normalizeBooking(response.data.booking),
    },
  };
}

export async function uploadServiceCompletionProof(bookingId: string, payload: ServiceCompletionPayload) {
  const token = getSessionToken();

  if (!token) {
    if (ENABLE_MOCK_FALLBACK) {
      const booking = getServiceBookingById(bookingId);
      if (!booking) {
        throw new ApiError("Booking not found", 404);
      }

      const next = cloneBooking(booking);
      next.completionProof = {
        ...next.completionProof,
        beforeImages: payload.beforeImages,
        afterImages: payload.afterImages,
        otpConfirmed: Boolean(payload.otp),
        signatureName: payload.signatureName ?? next.completionProof.signatureName ?? null,
        note: payload.note ?? next.completionProof.note ?? null
      };

      return { data: { booking: next } };
    }
    throw new ApiError("Authentication required", 401);
  }

  return apiRequest<ApiSlice<{ booking: Partial<ServiceBookingDetail> & { bookingId: string }; timeline?: ServiceBookingDetail["timeline"] }>>(
    `/executor/bookings/${encodeURIComponent(bookingId)}/proof`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload)
    }
  );
}

export async function updateServiceLocation(payload: { bookingId: string; latitude: number; longitude: number; accuracy?: number }) {
  const token = getSessionToken();

  if (!token) {
    if (ENABLE_MOCK_FALLBACK) {
      void payload;
      return { data: { success: true } };
    }
    throw new ApiError("Authentication required", 401);
  }

  return apiRequest<ApiSlice<{ success: boolean }>>("/executor/location/update", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload)
  });
}

export async function fetchServiceNotifications(
  signal?: AbortSignal
): Promise<ApiSlice<{ notifications: ServiceNotification[] }>> {
  const token = getSessionToken();

  if (!token) {
    if (ENABLE_MOCK_FALLBACK) {
      return { data: { notifications: serviceNotifications } };
    }
    throw new ApiError("Authentication required", 401);
  }

  try {
    return await apiRequest<ApiSlice<{ notifications: ServiceNotification[] }>>("/executor/notifications", {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal,
    });
  } catch (error) {
    if (shouldUseMockFallback(error)) {
      return { data: { notifications: serviceNotifications } };
    }
    throw error;
  }
}

export async function fetchServicePerformance(
  signal?: AbortSignal
): Promise<ApiSlice<{ performance: ServicePerformanceStats }>> {
  const token = getSessionToken();

  if (!token) {
    if (ENABLE_MOCK_FALLBACK) {
      return { data: { performance: servicePerformanceStats } };
    }
    throw new ApiError("Authentication required", 401);
  }

  try {
    return await apiRequest<ApiSlice<{ performance: ServicePerformanceStats }>>("/executor/performance", {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal,
    });
  } catch (error) {
    if (shouldUseMockFallback(error)) {
      return { data: { performance: servicePerformanceStats } };
    }
    throw error;
  }
}
