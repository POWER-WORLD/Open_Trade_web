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
  email?: string;
  phone?: string | null;
  shop_id?: string | null;
  shop_name?: string | null;
  role: OpsRole;
  status: AccountStatus;
  mustChangePassword?: boolean;
  must_change_password?: boolean;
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
    must_change_password?: boolean;
    mustChangePassword?: boolean;
    user: {
      role: ApiRole;
      employee_id: string;
      deliver_agent_id?: string;
      executor_id?: string;
      shop_id?: string | null;
      shop_name?: string | null;
      name: string;
      email: string;
      status: AccountStatus;
      must_change_password?: boolean;
      mustChangePassword?: boolean;
    };
  };
  error: unknown;
}
