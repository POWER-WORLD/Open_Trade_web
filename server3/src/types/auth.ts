export type AuthRole = 'delivery_person' | 'service_operator';
export type ApplicationRole = AuthRole;
export type ApplicationStatus = 'pending' | 'under_review' | 'approved' | 'rejected' | 'resubmission_required';

export type AuthPayload = {
  role: AuthRole;
  employeeId: string;
  agentId?: number;
  operatorId?: number;
  name: string;
  email: string;
};
