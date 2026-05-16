import jwt from 'jsonwebtoken';

import { env } from '../../config/env';
import { queryOne } from '../../db/pool';
import { getMongoDb } from '../../database/mongodb';
import { AppError } from '../../utils/appError';
import type { AuthPayload, AuthRole } from '../../types/auth';
import { verifyPassword } from '../../utils/password';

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
  status: string;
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

async function findServiceOperatorInMongo(identifier: string) {
  const db = getMongoDb();
  const query = { $or: [{ operatorId: identifier }, { employeeId: identifier }, { email: { $regex: `^${identifier}$`, $options: 'i' } }] };
  const doc = await db.collection('service_executors').findOne(query) || await db.collection('service_executors').findOne({ $or: [{ employeeId: identifier }, { email: { $regex: `^${identifier}$`, $options: 'i' } }] });
  return doc;
}

function getStatusError(status: string) {
  const normalized = status.toLowerCase();
  if (normalized === 'pending' || normalized === 'under_review') {
    return new AppError(403, 'Application is pending review.', { status: 'pending' });
  }
  if (normalized === 'approved' || normalized === 'inactive') {
    return new AppError(403, 'Account activation is pending.', { status: 'activation_pending' });
  }
  if (normalized === 'rejected') {
    return new AppError(403, 'Application was rejected.', { status: 'rejected' });
  }
  if (normalized === 'suspended') {
    return new AppError(403, 'Account is suspended.', { status: 'suspended' });
  }
  return new AppError(401, 'Invalid credentials.');
}

function ensureActiveStatus(status: string) {
  if (status !== 'active') {
    throw getStatusError(status);
  }
}

function toUser(role: AuthRole, record: DeliveryAgentRow | ServiceOperatorRow): AuthUser {
  if (role === 'delivery_person') {
    const agent = record as DeliveryAgentRow;
    return {
      role,
      employeeId: agent.agent_id,
      dbId: agent.id,
      name: agent.name,
      email: agent.email,
      status: agent.status,
    };
  }

  const operator = record as ServiceOperatorRow;
  return {
    role,
    employeeId: operator.operator_id,
    dbId: operator.id,
    name: operator.name,
    email: operator.email,
    status: operator.status,
  };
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
        // Fallback: check MongoDB worker profiles created by older admin flows
        const mongo = getMongoDb();
        const doc = await mongo.collection('delivery_agents').findOne({ $or: [{ employeeId: identifier }, { agentId: identifier }, { email: { $regex: `^${identifier}$`, $options: 'i' } }] });
        if (!doc) throw new AppError(401, 'Invalid credentials.');
        ensureActiveStatus(doc.status || 'active');
        const okMongo = await verifyPassword(password, doc.hashedPassword || doc.passwordHash || doc.password || '');
        if (!okMongo) throw new AppError(401, 'Invalid credentials.');
        return toUser(role, { id: doc._id, agent_id: doc.employeeId || doc.agentId || doc.agent_id, name: doc.fullName || doc.name, email: doc.email, phone: doc.phone, password_hash: doc.hashedPassword || doc.passwordHash || '', status: doc.status || 'active' } as any);
      }
      ensureActiveStatus(record.status);
      const ok = await verifyPassword(password, record.password_hash);
      if (!ok) {
        throw new AppError(401, 'Invalid credentials.');
      }
      return toUser(role, record);
    }

    const record = await findServiceOperator(identifier);
    if (!record) {
      // Fallback to MongoDB records (legacy admin approval path)
      const mongoDoc = await findServiceOperatorInMongo(identifier);
      if (!mongoDoc) throw new AppError(401, 'Invalid credentials.');
      ensureActiveStatus(mongoDoc.status || 'active');
      const okMongo = await verifyPassword(password, mongoDoc.hashedPassword || mongoDoc.passwordHash || mongoDoc.password || '');
      if (!okMongo) throw new AppError(401, 'Invalid credentials.');
      return toUser(role, { id: mongoDoc._id, operator_id: mongoDoc.employeeId || mongoDoc.operatorId || mongoDoc.operator_id, name: mongoDoc.fullName || mongoDoc.name, email: mongoDoc.email, phone: mongoDoc.phone, password_hash: mongoDoc.hashedPassword || mongoDoc.passwordHash || '', status: mongoDoc.status || 'active' } as any);
    }
    ensureActiveStatus(record.status);
    const ok = await verifyPassword(password, record.password_hash);
    if (!ok) {
      throw new AppError(401, 'Invalid credentials.');
    }

    return toUser(role, record);
  },

  async authenticateAny(identifier: string, password: string): Promise<AuthUser> {
    const delivery = await findDeliveryAgent(identifier);
    if (delivery) {
      ensureActiveStatus(delivery.status);
      const ok = await verifyPassword(password, delivery.password_hash);
      if (!ok) {
        throw new AppError(401, 'Invalid credentials.');
      }
      return toUser('delivery_person', delivery);
    }

    const operator = await findServiceOperator(identifier);
    if (operator) {
      ensureActiveStatus(operator.status);
      const ok = await verifyPassword(password, operator.password_hash);
      if (!ok) {
        throw new AppError(401, 'Invalid credentials.');
      }
      return toUser('service_operator', operator);
    }

    throw new AppError(401, 'Invalid credentials.');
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
