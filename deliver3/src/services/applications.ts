import type {
  ApplicationLoginResult,
  ApplicationRole,
  ApplicationStatus,
  ApplicationStatusLog,
  ApplicationStatusResult,
  ApplicationSubmissionResult,
  DeliveryApplicationDraft,
  ServiceExecutorApplicationDraft,
  ApplicationUploadManifest,
  ShopOption
} from "@/types/application";
import { apiRequest } from "@/services/http";
import type { ApiLoginResponse, ApiRole } from "@/types/auth";
import { fromApiRole, toApiRole } from "@/features/auth/roles";

type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T;
  error: unknown;
};

export interface SerializedApplicationDraft extends Record<string, unknown> {
  uploads: ApplicationUploadManifest[];
}

type AuthSessionUser = {
  role: string;
  employee_id?: string;
  employeeId?: string;
  name: string;
  email: string;
  status: string;
};

interface RawStatusLog {
  status: ApplicationStatus;
  label: string;
  note?: string | null;
  created_at?: string;
  createdAt?: string;
}

interface RawApplicationStatus {
  application_number?: string;
  applicationNumber?: string;
  role: string;
  full_name?: string;
  fullName?: string;
  phone: string;
  email: string;
  shop_id?: string | null;
  shop_name?: string | null;
  status: ApplicationStatus;
  employee_id?: string | null;
  employeeId?: string | null;
  activated_at?: string | null;
  activatedAt?: string | null;
  temporary_password?: string | null;
  temporaryPassword?: string | null;
  must_change_password?: boolean;
  mustChangePassword?: boolean;
  is_temporary_password?: boolean;
  isTemporaryPassword?: boolean;
  rejected_reason?: string | null;
  rejectedReason?: string | null;
  logs?: RawStatusLog[];
}

const SHOP_CACHE_TTL_MS = 60_000;
const shopsCache = new Map<string, { data: ShopOption[]; expiresAt: number }>();
const shopsInFlight = new Map<string, Promise<ShopOption[]>>();

function normalizeRole(role: string): ApplicationRole {
  if (role === "delivery-agent" || role === "service-executor") {
    return role;
  }

  return fromApiRole(role as ApiRole);
}

function normalizeLoginResult(
  token: string,
  user: AuthSessionUser & { mustChangePassword?: boolean; isTemporaryPassword?: boolean },
  mustChangePasswordOverride?: boolean
): ApplicationLoginResult {
  const mustChange = typeof mustChangePasswordOverride === "boolean"
    ? mustChangePasswordOverride
    : Boolean(user.mustChangePassword);

  return {
    token,
    role: normalizeRole(user.role),
    employeeId: user.employee_id ?? user.employeeId ?? "",
    status: user.status,
    name: user.name,
    email: user.email,
    mustChangePassword: mustChange,
    isTemporaryPassword: user.isTemporaryPassword ?? mustChange,
  };
}

function withRole(role: ApplicationRole, draft: DeliveryApplicationDraft | ServiceExecutorApplicationDraft): SerializedApplicationDraft {
  return {
    role,
    ...draft,
    uploads: []
  };
}

export function serializeApplicationFiles(documents: Array<{ type: ApplicationUploadManifest["type"]; label: string; files: File[] }>) {
  return documents.flatMap((document) =>
    document.files.map((file) => ({
      type: document.type,
      label: document.label,
      fileName: file.name,
      mimeType: file.type || "application/octet-stream",
      size: file.size
    }))
  );
}

export async function fetchEligibleShops(role?: ApplicationRole, signal?: AbortSignal): Promise<ShopOption[]> {
  const cacheKey = role ?? "all";
  const now = Date.now();
  const cached = shopsCache.get(cacheKey);
  if (cached && cached.expiresAt > now) {
    return cached.data;
  }

  if (signal?.aborted) {
    return [];
  }

  let pending = shopsInFlight.get(cacheKey);
  if (!pending) {
    const query = role ? `?role=${encodeURIComponent(role)}` : "";
    pending = apiRequest<ApiResponse<ShopOption[]>>(`/applications/shops${query}`)
      .then((response) => {
        const list = Array.isArray(response.data) ? response.data : [];
        shopsCache.set(cacheKey, { data: list, expiresAt: Date.now() + SHOP_CACHE_TTL_MS });
        return list;
      })
      .catch((error) => {
        console.error("[applications] Failed to fetch eligible shops:", error);
        return [];
      })
      .finally(() => {
        shopsInFlight.delete(cacheKey);
      });
    shopsInFlight.set(cacheKey, pending);
  }

  return pending;
}

export async function submitApplication(
  role: ApplicationRole,
  draft: DeliveryApplicationDraft | ServiceExecutorApplicationDraft,
  uploads: ApplicationUploadManifest[]
) {
  const endpoint = role === "delivery-agent" ? "/applications/delivery-agent" : "/applications/service-executor";

  const response = await apiRequest<ApiResponse<ApplicationSubmissionResult>>(endpoint, {
    method: "POST",
    body: JSON.stringify({
      ...withRole(role, draft),
      uploads
    })
  });

  return response.data;
}

export async function trackApplicationStatus(
  params: { applicationNumber?: string; identifier?: string },
  signal?: AbortSignal
) {
  const query = new URLSearchParams();
  if (params.applicationNumber) {
    query.set("applicationNumber", params.applicationNumber);
  }
  if (params.identifier) {
    query.set("identifier", params.identifier);
  }

  const response = await apiRequest<ApiResponse<RawApplicationStatus>>(
    `/applications/status${query.toString() ? `?${query.toString()}` : ""}`,
    { cache: "no-store", signal }
  );

  // Normalize API response (snake_case) to frontend types (camelCase)
  const d = response.data;
  const tempPwd = d.temporary_password ?? d.temporaryPassword ?? null;
  const normalizedRole: ApplicationRole =
    typeof d.role === "string" &&
    (d.role.includes("_") || d.role === "delivery_person" || d.role === "service_operator")
      ? fromApiRole(d.role as ApiRole)
      : normalizeRole(d.role);

  const logs: ApplicationStatusLog[] = Array.isArray(d.logs)
    ? d.logs.map((log) => ({
        status: log.status,
        label: log.label,
        note: log.note ?? null,
        createdAt: log.created_at ?? log.createdAt ?? ""
      }))
    : [];

  const mapped: ApplicationStatusResult = {
    applicationNumber: d.application_number ?? d.applicationNumber ?? "",
    role: normalizedRole,
    fullName: d.full_name ?? d.fullName ?? "",
    phone: d.phone,
    email: d.email,
    shop_id: d.shop_id ?? null,
    shop_name: d.shop_name ?? null,
    status: d.status,
    employeeId: d.employee_id ?? d.employeeId ?? null,
    activatedAt: d.activated_at ?? d.activatedAt ?? null,
    temporaryPassword: tempPwd,
    mustChangePassword: d.must_change_password ?? d.mustChangePassword ?? Boolean(tempPwd),
    isTemporaryPassword: d.is_temporary_password ?? d.isTemporaryPassword ?? Boolean(tempPwd),
    rejectedReason: d.rejected_reason ?? d.rejectedReason ?? null,
    logs
  };

  return mapped;
}

export async function loginEmployee(payload: { employeeId: string; password: string; role: ApplicationRole }) {
  const identifier = payload.employeeId.trim();
  const response = await apiRequest<ApiLoginResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify({
      role: toApiRole(payload.role),
      ...(identifier.includes("@") ? { email: identifier } : { employee_id: identifier }),
      password: payload.password
    })
  });

  const dataWithFlag = response.data as ApiLoginResponse["data"] & { mustChangePassword?: boolean };
  const mustChange = dataWithFlag.mustChangePassword ?? response.data.user?.mustChangePassword;
  return normalizeLoginResult(response.data.token, response.data.user, mustChange);
}

export async function updateInitialPassword(payload: {
  employeeId: string;
  currentPassword: string;
  newPassword: string;
  role?: ApplicationRole;
}): Promise<ApplicationLoginResult> {
  const identifier = payload.employeeId.trim();
  const response = await apiRequest<ApiLoginResponse>("/auth/update-password", {
    method: "POST",
    body: JSON.stringify({
      employee_id: identifier,
      current_password: payload.currentPassword,
      new_password: payload.newPassword,
      role: payload.role ? toApiRole(payload.role) : undefined,
    }),
  });

  return normalizeLoginResult(response.data.token, response.data.user, false);
}

export async function fetchCurrentEmployee(token: string, signal?: AbortSignal) {
  const response = await apiRequest<ApiResponse<{ user: AuthSessionUser }>>("/auth/me", {
    headers: {
      Authorization: `Bearer ${token}`
    },
    cache: "no-store",
    signal,
  });

  return normalizeLoginResult(token, response.data.user);
}