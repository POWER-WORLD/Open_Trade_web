export type OpsRole = "delivery-agent" | "service-executor";

export type ApiRole = "delivery_person" | "service_operator";

export type AccountStatus =
  | "pending"
  | "under_review"
  | "approved"
  | "rejected"
  | "resubmission_required"
  | "inactive"
  | "active"
  | "suspended";

export interface OpsUserProfile {
  id: string;
  employeeId: string;
  name: string;
  role: OpsRole;
  status: AccountStatus;
}

export interface AuthSession {
  token: string;
  profile: OpsUserProfile;
}

export interface LoginPayload {
  role: OpsRole;
  employeeId: string;
  password: string;
}

export interface ApiLoginResponse {
  success: boolean;
  message: string;
  data: {
    token: string;
    mustChangePassword?: boolean;
    user: {
      role: ApiRole;
      employee_id: string;
      name: string;
      email: string;
      status: AccountStatus;
      mustChangePassword?: boolean;
    };
  };
  error: unknown;
}
