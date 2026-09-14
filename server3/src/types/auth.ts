export type AuthRole = 'delivery_person' | 'service_operator';
export type ApplicationRole = AuthRole;
export type ApplicationStatus = 'pending' | 'under_review' | 'approved' | 'rejected' | 'resubmission_required';

export type AuthPayload = {
  role: AuthRole;
  employeeId: string;
  agentId?: string | number;
  operatorId?: string | number;
  name: string;
  email: string;
};
