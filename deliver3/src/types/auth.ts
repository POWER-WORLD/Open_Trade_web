export type OpsRole = "delivery-agent" | "service-executor";

export type ApiRole = "delivery_person" | "service_operator";

export type TokenScope = "password_reset_only" | "full_access";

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
  passwordResetRequired?: boolean;
  tokenScope?: TokenScope;
}

export interface AuthSession {
  token: string;
  mustChangePassword: boolean;
  passwordResetRequired: boolean;
  tokenScope: TokenScope;
  profile: OpsUserProfile;
}

export interface LoginPayload {
  role?: OpsRole;
  employeeId: string;
  password: string;
}

export interface UpdatePasswordPayload {
  token?: string | null;
  employeeId?: string;
  currentPassword?: string;
  newPassword: string;
  role?: OpsRole;
}

export interface ApiAuthUser {
  role: ApiRole | OpsRole | string;
  employee_id?: string;
  employeeId?: string;
  deliver_agent_id?: string;
  executor_id?: string;
  shop_id?: string | null;
  shop_name?: string | null;
  name: string;
  email: string;
  phone?: string | null;
  status: AccountStatus | string;
  must_change_password?: boolean;
  mustChangePassword?: boolean;
  passwordResetRequired?: boolean;
  password_reset_required?: boolean;
  is_temporary_password?: boolean;
  isTemporaryPassword?: boolean;
  tokenScope?: TokenScope;
  token_scope?: TokenScope;
}

export interface ApiLoginResponse {
  success: boolean;
  message: string;
  data: {
    token: string;
    must_change_password?: boolean;
    mustChangePassword?: boolean;
    passwordResetRequired?: boolean;
    password_reset_required?: boolean;
    tokenScope?: TokenScope;
    token_scope?: TokenScope;
    user: ApiAuthUser;
  };
  error: unknown;
}
