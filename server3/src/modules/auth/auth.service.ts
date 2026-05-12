import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

import { env } from '../../config/env';
import { queryOne } from '../../db/pool';
import { AppError } from '../../utils/appError';
import type { AuthPayload, AuthRole } from '../../types/auth';

type DeliveryAgentRow = {
  id: number;
  agent_id: string;
  name: string;
  email: string;
  phone: string;
  password_hash: string;
  status: string;
};

type ServiceOperatorRow = {
  id: number;
  operator_id: string;
  name: string;
  email: string;
  phone: string;
  password_hash: string;
  status: string;
};

export type AuthUser = {
  role: AuthRole;
  employeeId: string;
  dbId: number;
  name: string;
  email: string;
};

async function findDeliveryAgent(identifier: string): Promise<DeliveryAgentRow | null> {
  return queryOne<DeliveryAgentRow>(
    `SELECT id, agent_id, name, email, phone, password_hash, status
     FROM delivery_agents
     WHERE agent_id = $1 OR LOWER(email) = LOWER($1)
     LIMIT 1`,
    [identifier],
  );
}

async function findServiceOperator(identifier: string): Promise<ServiceOperatorRow | null> {
  return queryOne<ServiceOperatorRow>(
    `SELECT id, operator_id, name, email, phone, password_hash, status
     FROM service_operators
     WHERE operator_id = $1 OR LOWER(email) = LOWER($1)
     LIMIT 1`,
    [identifier],
  );
}

export const authService = {
  async authenticate(
    role: AuthRole,
    identifier: string,
    password: string,
  ): Promise<AuthUser> {
    if (role === 'delivery_person') {
      const record = await findDeliveryAgent(identifier);
      if (!record) {
        throw new AppError(401, 'Invalid credentials.');
      }
      if (record.status !== 'active') {
        throw new AppError(403, 'Account is inactive.');
      }
      const ok = await bcrypt.compare(password, record.password_hash);
      if (!ok) {
        throw new AppError(401, 'Invalid credentials.');
      }
      return {
        role,
        employeeId: record.agent_id,
        dbId: record.id,
        name: record.name,
        email: record.email,
      };
    }

    const record = await findServiceOperator(identifier);
    if (!record) {
      throw new AppError(401, 'Invalid credentials.');
    }
    if (record.status !== 'active') {
      throw new AppError(403, 'Account is inactive.');
    }
    const ok = await bcrypt.compare(password, record.password_hash);
    if (!ok) {
      throw new AppError(401, 'Invalid credentials.');
    }

    return {
      role,
      employeeId: record.operator_id,
      dbId: record.id,
      name: record.name,
      email: record.email,
    };
  },

  issueToken(user: AuthUser): string {
    const payload: AuthPayload = {
      role: user.role,
      employeeId: user.employeeId,
      name: user.name,
      email: user.email,
      ...(user.role === 'delivery_person'
        ? { agentId: user.dbId }
        : { operatorId: user.dbId }),
    };

    return jwt.sign(payload, env.jwtSecret, {
      expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'],
    });
  },
};
