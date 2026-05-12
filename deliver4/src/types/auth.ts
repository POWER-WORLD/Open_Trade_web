export type OpsRole = "delivery-agent" | "service-executor";

export type ApiRole = "delivery_person" | "service_operator";

export interface OpsUserProfile {
  id: string;
  employeeId: string;
  name: string;
  role: OpsRole;
  status: "active" | "inactive" | "suspended";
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
    user: {
      role: ApiRole;
      employee_id: string;
      name: string;
      email: string;
    };
  };
  error: unknown;
}
