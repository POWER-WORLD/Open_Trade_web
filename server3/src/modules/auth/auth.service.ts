import jwt from 'jsonwebtoken';
import crypto from 'crypto';

import { env } from '../../config/env';
import { pool, queryOne } from '../../db/pool';
import { getMongoDb } from '../../database/mongodb';
import { AppError } from '../../utils/appError';
import type { AuthPayload, AuthRole } from '../../types/auth';
import { verifyPassword } from '../../utils/password';

type DeliveryAgentRow = {
  id: string | number;
  agent_id: string;
  name: string;
  email: string;
  phone: string;
  password_hash: string;
  status: string;
};

type ServiceOperatorRow = {
  id: string | number;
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
  delivery_id?: string | number;
  delivery_full_name?: string;
  delivery_email?: string;
  delivery_status?: string;
  dbId: string | number;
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
      delivery_id: agent.agent_id,
      delivery_full_name: agent.name,
      delivery_email: agent.email,
      delivery_status: agent.status,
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
        // Fallback & Self-Healing: migrate legacy MongoDB worker profile to Delivery Neon (SSOT)
        const mongo = getMongoDb();
        const doc = await mongo.collection('delivery_agents').findOne({
          $or: [
            { delivery_id: identifier },
            { employeeId: identifier },
            { agentId: identifier },
            { agent_id: identifier },
            { email: { $regex: `^${identifier}$`, $options: 'i' } },
            { delivery_email: { $regex: `^${identifier}$`, $options: 'i' } }
          ]
        });
        if (!doc) throw new AppError(401, 'Invalid credentials.');
        ensureActiveStatus(doc.delivery_status || doc.status || 'active');
        const candidateHash = doc.passwordHash || doc.hashedPassword || '';
        const okMongo = await verifyPassword(password, candidateHash);
        if (!okMongo) throw new AppError(401, 'Invalid credentials.');

        const agentId = doc.delivery_id || doc.agentId || doc.employeeId || doc.agent_id;
        const agentUuid = String(doc._id || crypto.randomUUID());
        const agentName = doc.delivery_full_name || doc.fullName || doc.name || 'Delivery Agent';
        const agentEmail = doc.delivery_email || doc.email;
        const agentPhone = doc.delivery_phone_number || doc.phone;
        const agentStatus = doc.delivery_status || doc.status || 'active';

        // Auto-heal: populate Delivery Neon as the authoritative credentials SSOT
        await pool.query(
          `INSERT INTO delivery_agents (id, agent_id, name, email, phone, password_hash, status, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
           ON CONFLICT (agent_id) DO UPDATE
           SET name = EXCLUDED.name, email = EXCLUDED.email, phone = EXCLUDED.phone, password_hash = EXCLUDED.password_hash, status = EXCLUDED.status`,
          [agentUuid, agentId, agentName, agentEmail, agentPhone, candidateHash, agentStatus]
        );

        // Purge password hash from MongoDB
        await mongo.collection('delivery_agents').updateOne(
          { _id: doc._id },
          { $unset: { passwordHash: '', hashedPassword: '', password: '' } }
        );

        return toUser(role, {
          id: agentUuid,
          agent_id: agentId,
          name: agentName,
          email: agentEmail,
          phone: agentPhone,
          password_hash: candidateHash,
          status: agentStatus
        });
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
      // Fallback & Self-Healing: migrate legacy MongoDB service operator to Delivery Neon (SSOT)
      const mongo = getMongoDb();
      const mongoDoc = await findServiceOperatorInMongo(identifier);
      if (!mongoDoc) throw new AppError(401, 'Invalid credentials.');
      ensureActiveStatus(mongoDoc.status || 'active');
      const candidateHash = mongoDoc.passwordHash || mongoDoc.hashedPassword || '';
      const okMongo = await verifyPassword(password, candidateHash);
      if (!okMongo) throw new AppError(401, 'Invalid credentials.');

      const operatorId = mongoDoc.operatorId || mongoDoc.employeeId || mongoDoc.operator_id;
      const opUuid = String(mongoDoc._id || crypto.randomUUID());
      const opName = mongoDoc.fullName || mongoDoc.name || 'Service Operator';

      // Auto-heal: populate Delivery Neon as the authoritative credentials SSOT
      await pool.query(
        `INSERT INTO service_operators (id, operator_id, name, email, phone, password_hash, status, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
         ON CONFLICT (operator_id) DO UPDATE
         SET name = EXCLUDED.name, email = EXCLUDED.email, phone = EXCLUDED.phone, password_hash = EXCLUDED.password_hash, status = EXCLUDED.status`,
        [opUuid, operatorId, opName, mongoDoc.email, mongoDoc.phone, candidateHash, mongoDoc.status || 'active']
      );

      // Purge password hash from MongoDB
      await mongo.collection('service_executors').updateOne(
        { _id: mongoDoc._id },
        { $unset: { passwordHash: '', hashedPassword: '', password: '' } }
      );

      return toUser(role, {
        id: opUuid,
        operator_id: operatorId,
        name: opName,
        email: mongoDoc.email,
        phone: mongoDoc.phone,
        password_hash: candidateHash,
        status: mongoDoc.status || 'active'
      });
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
      delivery_full_name: user.name,
      delivery_email: user.email,
      name: user.name,
      email: user.email,
      ...(user.role === 'delivery_person'
        ? { delivery_id: user.dbId, agentId: user.dbId }
        : { provider_id: user.dbId, operatorId: user.dbId, provider_name: user.name, provider_email: user.email }),
    };

    return jwt.sign(payload, env.jwtSecret, {
      expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'],
    });
  },
};
