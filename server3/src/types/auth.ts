export type AuthRole = 'delivery_person' | 'service_operator';
export type ApplicationRole = AuthRole;
export type ApplicationStatus = 'pending' | 'under_review' | 'approved' | 'rejected' | 'resubmission_required';

export type AuthPayload = {
  role: AuthRole;
  employeeId: string;
  delivery_id?: string | number;
  delivery_full_name?: string;
  delivery_email?: string;
  provider_id?: string | number;
  provider_name?: string;
  provider_email?: string;
  agentId?: string | number;
  operatorId?: string | number;
  name: string;
  email: string;
  mustChangePassword?: boolean;
  isTemporaryPassword?: boolean;
};
