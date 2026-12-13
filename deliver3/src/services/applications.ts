import type {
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
import type { ApiRole } from "@/types/auth";
import { fromApiRole } from "@/features/auth/roles";
export { fetchCurrentEmployee, loginEmployee, updateInitialPassword } from "@/services/auth";

type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T;
  error: unknown;
};

export interface SerializedApplicationDraft extends Record<string, unknown> {
  uploads: ApplicationUploadManifest[];
}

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

export async function fetchEligibleShops(
  role?: ApplicationRole,
  signal?: AbortSignal,
  forceRefresh = false
): Promise<ShopOption[]> {
  const cacheKey = role ?? "all";
  const now = Date.now();
  const cached = shopsCache.get(cacheKey);
  if (!forceRefresh && cached && cached.expiresAt > now) {
    return cached.data;
  }

  if (signal?.aborted) {
    return [];
  }

  let pending = shopsInFlight.get(cacheKey);
  if (!pending || forceRefresh) {
    const query = role ? `?role=${encodeURIComponent(role)}` : "";
    pending = apiRequest<ApiResponse<Record<string, unknown>[]>>(`/applications/shops${query}`, { cache: "no-store" })
      .then((response) => {
        const rawList = Array.isArray(response.data) ? response.data : [];
        const list: ShopOption[] = rawList.map((raw) => {
          const shopType = String(raw.shop_type || raw.shopType || "goods") as ShopOption["shopType"];
          const sellerTypeLabel = String(
            raw.seller_type_label ||
              raw.sellerTypeLabel ||
              (shopType === "hybrid_seller" ? "Hybrid Seller" : shopType === "services" ? "Services Seller" : "Goods Seller")
          );
          return {
            shop_id: String(raw.shop_id || ""),
            seller_id: String(raw.seller_id || ""),
            shop_name: String(raw.shop_name || "Merchant Store"),
            shopType,
            sellerTypeLabel,
            shopStatus: String(raw.shop_status || raw.shopStatus || "active"),
            city: raw.city ? String(raw.city) : undefined,
            state: raw.state ? String(raw.state) : undefined,
            address: raw.address ? String(raw.address) : undefined,
            description: raw.description ? String(raw.description) : undefined,
          };
        });
        shopsCache.set(cacheKey, { data: list, expiresAt: Date.now() + SHOP_CACHE_TTL_MS });
        return list;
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