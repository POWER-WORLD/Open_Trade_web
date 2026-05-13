import type {
  ApplicationLoginResult,
  ApplicationRole,
  ApplicationStatusResult,
  ApplicationSubmissionResult,
  DeliveryApplicationDraft,
  ServiceExecutorApplicationDraft,
  ApplicationUploadManifest
} from "@/types/application";
import { apiRequest } from "@/services/http";

type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T;
  error: unknown;
};

export interface SerializedApplicationDraft extends Record<string, unknown> {
  uploads: ApplicationUploadManifest[];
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

  return response.data;
}

export async function loginEmployee(payload: { employeeId: string; password: string }) {
  const response = await apiRequest<ApiResponse<ApplicationLoginResult>>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ employee_id: payload.employeeId, password: payload.password })
  });

  return response.data;
}

export async function fetchCurrentEmployee(token: string) {
  const response = await apiRequest<ApiResponse<ApplicationLoginResult>>("/auth/me", {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  return response.data;
}