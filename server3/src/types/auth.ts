export type AuthRole = 'delivery_person' | 'service_operator';
export type ApplicationRole = AuthRole;
export type ApplicationStatus = 'pending' | 'under_review' | 'approved' | 'rejected' | 'resubmission_required';
export type TokenScope = 'password_reset_only' | 'full_access';

export type AuthPayload = {
  role: AuthRole;
  employeeId: string;
  employee_id?: string;
  deliver_agent_id?: string;
  executor_id?: string;
  delivery_id?: string | number;
  delivery_full_name?: string;
  delivery_email?: string;
  provider_id?: string | number;
  provider_name?: string;
  provider_email?: string;
  shop_id?: string;
  shop_name?: string;
  name: string;
  email: string;
  scope?: TokenScope;
  tokenScope?: TokenScope;
  must_change_password?: boolean;
  mustChangePassword?: boolean;
  passwordResetRequired?: boolean;
  isTemporaryPassword?: boolean;
};
