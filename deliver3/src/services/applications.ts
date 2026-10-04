import type {
  ApplicationLoginResult,
  ApplicationRole,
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
  const mustChange = typeof mustChangePasswordOverride === 'boolean'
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

export async function fetchEligibleShops(role?: ApplicationRole): Promise<ShopOption[]> {
  try {
    const query = role ? `?role=${role}` : "";
    const response = await apiRequest<ApiResponse<ShopOption[]>>(`/applications/shops${query}`);
    return Array.isArray(response.data) ? response.data : [];
  } catch (error) {
    console.error("[applications] Failed to fetch eligible shops:", error);
    return [];
  }
}

export async function submitApplication(role: ApplicationRole, draft: DeliveryApplicationDraft | ServiceExecutorApplicationDraft, uploads: ApplicationUploadManifest[]) {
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

export async function trackApplicationStatus(params: { applicationNumber?: string; identifier?: string }) {
  const query = new URLSearchParams();
  if (params.applicationNumber) {
    query.set("applicationNumber", params.applicationNumber);
  }
  if (params.identifier) {
    query.set("identifier", params.identifier);
  }

  const response = await apiRequest<ApiResponse<ApplicationStatusResult>>(
    `/applications/status${query.toString() ? `?${query.toString()}` : ""}`
  );

  // Normalize API response (snake_case) to frontend types (camelCase)
  const d: any = response.data;

  const mapped = {
    applicationNumber: d.application_number ?? d.applicationNumber,
    role: typeof d.role === "string" && (d.role.includes("_") || d.role === "delivery_person" || d.role === "service_operator") ? fromApiRole(d.role) : d.role,
    fullName: d.full_name ?? d.fullName,
    phone: d.phone,
    email: d.email,
    shopId: d.shop_id ?? d.shopId ?? null,
    shopName: d.shop_name ?? d.shopName ?? null,
    status: d.status,
    employeeId: d.employee_id ?? d.employeeId ?? null,
    activatedAt: d.activated_at ?? d.activatedAt ?? null,
    temporaryPassword: d.temporary_password ?? d.temporaryPassword ?? null,
    mustChangePassword: d.must_change_password ?? d.mustChangePassword ?? Boolean(d.temporary_password ?? d.temporaryPassword),
    isTemporaryPassword: d.is_temporary_password ?? d.isTemporaryPassword ?? Boolean(d.temporary_password ?? d.temporaryPassword),
    rejectedReason: d.rejected_reason ?? d.rejectedReason ?? null,
    logs: Array.isArray(d.logs)
      ? d.logs.map((log: any) => ({
          status: log.status,
          label: log.label,
          note: log.note ?? log.note,
          createdAt: log.created_at ?? log.createdAt
        }))
      : []
  } as ApplicationStatusResult;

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

  const mustChange = (response.data as any).mustChangePassword ?? (response.data.user as any)?.mustChangePassword;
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

export async function fetchCurrentEmployee(token: string) {
  const response = await apiRequest<ApiResponse<{ user: AuthSessionUser }>>("/auth/me", {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  return normalizeLoginResult(token, response.data.user);
}