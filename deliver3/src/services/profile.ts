import { apiRequest } from "@/services/http";
import type { ApplicationRole } from "@/types/application";

export interface WorkerProfileRecord {
  employee_id: string;
  full_name: string;
  email: string;
  phone: string | null;
  shop_id: string | null;
  shop_name: string | null;
  city: string | null;
  state: string | null;
  status: string;
  is_available: boolean;
  vehicle_type?: string | null;
  vehicle_number?: string | null;
  categories?: string[];
  subcategories?: string[];
  experience_years?: number | null;
  skills?: string[];
  completed_tasks: number;
  rating: number | null;
  account_activated_at: string | null;
}

interface WorkerProfileResponse {
  success: boolean;
  message?: string;
  data?: {
    profile?: WorkerProfileRecord;
  };
}

function getProfileEndpoint(role: ApplicationRole): string {
  return role === "delivery-agent" ? "/delivery/profile" : "/executor/profile";
}

export async function fetchWorkerProfile(
  role: ApplicationRole,
  token: string,
  options?: { signal?: AbortSignal }
): Promise<WorkerProfileRecord> {
  const response = await apiRequest<WorkerProfileResponse>(getProfileEndpoint(role), {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    signal: options?.signal,
  });

  if (!response?.data?.profile) {
    throw new Error("Worker profile payload was missing from the server response.");
  }

  return response.data.profile;
}

export async function updateWorkerAvailability(
  role: ApplicationRole,
  token: string,
  is_available: boolean
): Promise<WorkerProfileRecord> {
  const response = await apiRequest<WorkerProfileResponse>(getProfileEndpoint(role), {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ is_available }),
  });

  if (!response?.data?.profile) {
    throw new Error("Updated worker profile payload was missing from the server response.");
  }

  return response.data.profile;
}

