export type AuthRole = 'delivery_person' | 'service_operator';

export type AuthPayload = {
  role: AuthRole;
  employeeId: string;
  agentId?: number;
  operatorId?: number;
  name: string;
  email: string;
};
