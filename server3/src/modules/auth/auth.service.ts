import jwt from 'jsonwebtoken';
import crypto from 'crypto';

import { env } from '../../config/env';
import { logger } from '../../config/logger';
import { pool, queryOne } from '../../db/pool';
import { getMongoDb } from '../../database/mongodb';
import { AppError } from '../../utils/appError';
import type { AuthPayload, AuthRole } from '../../types/auth';
import { verifyPassword, hashPassword } from '../../utils/password';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildCaseInsensitiveExactRegex(value: string) {
  return { $regex: `^${escapeRegex(value.trim())}$`, $options: 'i' };
}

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
  shop_id?: string;
  shop_name?: string;
  dbId: string | number;
  name: string;
  email: string;
  status: string;
  mustChangePassword?: boolean;
  isTemporaryPassword?: boolean;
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
  const emailRegex = buildCaseInsensitiveExactRegex(identifier);
  return db.collection('service_executors').findOne({
    $or: [
      { operatorId: identifier },
      { provider_id: identifier },
      { employeeId: identifier },
      { executor_id: identifier },
      { email: emailRegex },
      { provider_email: emailRegex },
    ],
  });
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

async function getWorkerContext(
  role: AuthRole,
  identifier: string,
  email?: string,
): Promise<{ mustChangePassword: boolean; shop_id: string; shop_name: string }> {
  try {
    const mongo = getMongoDb();
    const isDelivery = role === 'delivery_person';
    const workerCol = isDelivery ? 'delivery_agents' : 'service_executors';
    const appCol = isDelivery ? 'delivery_agent_applications' : 'service_executor_applications';
    const idKey = isDelivery ? 'delivery_id' : 'operator_id';
    const emailRegex = buildCaseInsensitiveExactRegex(email || identifier);

    const [worker, app] = await Promise.all([
      mongo.collection(workerCol).findOne(
        {
          $or: [
            { employeeId: identifier },
            { [idKey]: identifier },
            { deliver_agent_id: identifier },
            { agentId: identifier },
            { provider_id: identifier },
            { executor_id: identifier },
            { email: emailRegex },
            { delivery_email: emailRegex },
            { deliver_agent_email: emailRegex },
            { provider_email: emailRegex },
          ],
        },
        {
          projection: {
            mustChangePassword: 1,
            must_change_password: 1,
            isTemporaryPassword: 1,
            tempPasswordUsedCount: 1,
            shop_id: 1,
            shop_name: 1,
          },
        },
      ),
      mongo.collection(appCol).findOne(
        {
          $or: [
            { applicationId: identifier },
            { employeeId: identifier },
            { email: emailRegex },
          ],
        },
        {
          projection: {
            mustChangePassword: 1,
            must_change_password: 1,
            isTemporaryPassword: 1,
            temporaryPassword: 1,
            shop_id: 1,
            shop_name: 1,
          },
        },
      ),
    ]);

    const shop_id = String(worker?.shop_id || app?.shop_id || '');
    const shop_name = String(worker?.shop_name || app?.shop_name || '');

    if (worker) {
      if (
        worker.must_change_password === true ||
        worker.mustChangePassword === true ||
        worker.isTemporaryPassword === true
      ) {
        return { mustChangePassword: true, shop_id, shop_name };
      }
      if (worker.must_change_password === false || worker.mustChangePassword === false) {
        return { mustChangePassword: false, shop_id, shop_name };
      }
      if (worker.tempPasswordUsedCount === 0) {
        return { mustChangePassword: true, shop_id, shop_name };
      }
    }

    if (app) {
      if (
        app.must_change_password === true ||
        app.mustChangePassword === true ||
        app.isTemporaryPassword === true ||
        Boolean(app.temporaryPassword)
      ) {
        return { mustChangePassword: true, shop_id, shop_name };
      }
      if (app.must_change_password === false || app.mustChangePassword === false) {
        return { mustChangePassword: false, shop_id, shop_name };
      }
    }

    return { mustChangePassword: false, shop_id, shop_name };
  } catch (err: any) {
    logger.warn({ err: err?.message }, '[authService] Error checking worker context');
    return { mustChangePassword: false, shop_id: '', shop_name: '' };
  }
}

async function toUser(role: AuthRole, record: DeliveryAgentRow | ServiceOperatorRow): Promise<AuthUser> {
  const isDelivery = role === 'delivery_person';
  const employeeId = isDelivery
    ? String((record as DeliveryAgentRow).agent_id)
    : String((record as ServiceOperatorRow).operator_id);
  const { mustChangePassword: mustChange, shop_id, shop_name } = await getWorkerContext(
    role,
    employeeId,
    record.email,
  );

  if (isDelivery) {
    const agent = record as DeliveryAgentRow;
    return {
      role,
      delivery_id: agent.agent_id,
      delivery_full_name: agent.name,
      delivery_email: agent.email,
      delivery_status: agent.status,
      shop_id,
      shop_name,
      employeeId: agent.agent_id,
      dbId: agent.id,
      name: agent.name,
      email: agent.email,
      status: agent.status,
      mustChangePassword: mustChange,
      isTemporaryPassword: mustChange,
    };
  }

  const operator = record as ServiceOperatorRow;
  return {
    role,
    shop_id,
    shop_name,
    employeeId: operator.operator_id,
    dbId: operator.id,
    name: operator.name,
    email: operator.email,
    status: operator.status,
    mustChangePassword: mustChange,
    isTemporaryPassword: mustChange,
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
        const emailRegex = buildCaseInsensitiveExactRegex(identifier);
        const doc = await mongo.collection('delivery_agents').findOne({
          $or: [
            { delivery_id: identifier },
            { employeeId: identifier },
            { agentId: identifier },
            { agent_id: identifier },
            { email: emailRegex },
            { delivery_email: emailRegex },
          ],
        });
        if (!doc) throw new AppError(401, 'Invalid credentials.');
        ensureActiveStatus(doc.delivery_status || doc.status || 'active');
        const candidateHash = doc.passwordHash || doc.hashedPassword || '';
        let okMongo = false;
        if (candidateHash) {
          okMongo = await verifyPassword(password, candidateHash);
        } else if (doc.temporaryPassword) {
          okMongo = String(doc.temporaryPassword).trim() === String(password).trim();
        }
        if (!okMongo) throw new AppError(401, 'Invalid credentials.');

        const hashToStore = candidateHash || await hashPassword(password);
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
          [agentUuid, agentId, agentName, agentEmail, agentPhone, hashToStore, agentStatus]
        );

        // Purge password hash from MongoDB
        await mongo.collection('delivery_agents').updateOne(
          { _id: doc._id },
          { $unset: { passwordHash: '', hashedPassword: '', password: '' } }
        );

        return await toUser(role, {
          id: agentUuid,
          agent_id: agentId,
          name: agentName,
          email: agentEmail,
          phone: agentPhone,
          password_hash: hashToStore,
          status: agentStatus
        });
      }
      ensureActiveStatus(record.status);
      const ok = await verifyPassword(password, record.password_hash);
      if (!ok) {
        throw new AppError(401, 'Invalid credentials.');
      }
      return await toUser(role, record);
    }

    const record = await findServiceOperator(identifier);
    if (!record) {
      // Fallback & Self-Healing: migrate legacy MongoDB service operator to Delivery Neon (SSOT)
      const mongo = getMongoDb();
      const mongoDoc = await findServiceOperatorInMongo(identifier);
      if (!mongoDoc) throw new AppError(401, 'Invalid credentials.');
      ensureActiveStatus(mongoDoc.status || 'active');
      const candidateHash = mongoDoc.passwordHash || mongoDoc.hashedPassword || '';
      let okMongo = false;
      if (candidateHash) {
        okMongo = await verifyPassword(password, candidateHash);
      } else if (mongoDoc.temporaryPassword) {
        okMongo = String(mongoDoc.temporaryPassword).trim() === String(password).trim();
      }
      if (!okMongo) throw new AppError(401, 'Invalid credentials.');

      const hashToStore = candidateHash || await hashPassword(password);
      const operatorId = mongoDoc.operatorId || mongoDoc.employeeId || mongoDoc.operator_id;
      const opUuid = String(mongoDoc._id || crypto.randomUUID());
      const opName = mongoDoc.fullName || mongoDoc.name || 'Service Operator';

      // Auto-heal: populate Delivery Neon as the authoritative credentials SSOT
      await pool.query(
        `INSERT INTO service_operators (id, operator_id, name, email, phone, password_hash, status, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
         ON CONFLICT (operator_id) DO UPDATE
         SET name = EXCLUDED.name, email = EXCLUDED.email, phone = EXCLUDED.phone, password_hash = EXCLUDED.password_hash, status = EXCLUDED.status`,
        [opUuid, operatorId, opName, mongoDoc.email, mongoDoc.phone, hashToStore, mongoDoc.status || 'active']
      );

      // Purge password hash from MongoDB
      await mongo.collection('service_executors').updateOne(
        { _id: mongoDoc._id },
        { $unset: { passwordHash: '', hashedPassword: '', password: '' } }
      );

      return await toUser(role, {
        id: opUuid,
        operator_id: operatorId,
        name: opName,
        email: mongoDoc.email,
        phone: mongoDoc.phone,
        password_hash: hashToStore,
        status: mongoDoc.status || 'active',
      });
    }
    ensureActiveStatus(record.status);
    const ok = await verifyPassword(password, record.password_hash);
    if (!ok) {
      throw new AppError(401, 'Invalid credentials.');
    }

    return await toUser(role, record);
  },

  async authenticateAny(identifier: string, password: string): Promise<AuthUser> {
    try {
      return await this.authenticate('delivery_person', identifier, password);
    } catch (deliveryErr: any) {
      if (deliveryErr instanceof AppError && deliveryErr.statusCode === 403) {
        throw deliveryErr;
      }
      try {
        return await this.authenticate('service_operator', identifier, password);
      } catch (operatorErr: any) {
        if (operatorErr instanceof AppError && operatorErr.statusCode === 403) {
          throw operatorErr;
        }
        throw new AppError(401, 'Invalid credentials.');
      }
    }
  },

  async updateInitialPassword(input: {
    identifier: string;
    currentPassword: string;
    newPassword: string;
    role?: string;
  }): Promise<{ token: string; user: AuthUser }> {
    const { identifier, currentPassword, newPassword } = input;
    if (!identifier) throw new AppError(400, 'Employee ID or email is required.');
    if (!currentPassword) throw new AppError(400, 'Current temporary password is required.');
    if (!newPassword || newPassword.length < 6) throw new AppError(400, 'New password must be at least 6 characters.');

    // 1. Authenticate with current credentials
    const user = await this.authenticateAny(identifier, currentPassword);

    // 2. Hash new password
    const newHash = await hashPassword(newPassword);

    // 3. Update Delivery Neon Postgres SSOT & MongoDB Worker Profile + Application concurrently
    const mongo = getMongoDb();
    const isDelivery = user.role === 'delivery_person';
    const workerCol = isDelivery ? 'delivery_agents' : 'service_executors';
    const appCol = isDelivery ? 'delivery_agent_applications' : 'service_executor_applications';
    const nowIso = new Date().toISOString();

    const pgUpdate = isDelivery
      ? pool.query(
          `UPDATE delivery_agents
           SET password_hash = $1, delivery_password_hash = $1
           WHERE agent_id = $2 OR delivery_id = $2 OR LOWER(email) = LOWER($2)`,
          [newHash, user.employeeId],
        )
      : pool.query(
          `UPDATE service_operators
           SET password_hash = $1
           WHERE operator_id = $2 OR provider_id = $2 OR LOWER(email) = LOWER($2)`,
          [newHash, user.employeeId],
        );

    await Promise.all([
      pgUpdate,
      mongo.collection(workerCol).updateOne(
        { $or: [{ employeeId: user.employeeId }, { deliver_agent_id: user.employeeId }, { delivery_id: user.employeeId }, { operator_id: user.employeeId }, { provider_id: user.employeeId }, { email: buildCaseInsensitiveExactRegex(user.email) }] },
        {
          $set: {
            must_change_password: false,
            mustChangePassword: false,
            isTemporaryPassword: false,
            tempPasswordUsedCount: 1,
            passwordUpdatedAt: nowIso,
            updatedAt: nowIso,
          },
          $unset: { passwordHash: '', password_hash: '', hashedPassword: '', password: '', temporaryPassword: '' },
        },
      ),
      mongo.collection(appCol).updateOne(
        { $or: [{ employeeId: user.employeeId }, { email: buildCaseInsensitiveExactRegex(user.email) }] },
        {
          $set: {
            must_change_password: false,
            mustChangePassword: false,
            isTemporaryPassword: false,
            temporaryPassword: null,
            passwordUpdatedAt: nowIso,
            updatedAt: nowIso,
          },
        },
      ),
    ]);

    const updatedUser: AuthUser = {
      ...user,
      mustChangePassword: false,
      isTemporaryPassword: false,
    };

    const token = this.issueToken(updatedUser);
    return { token, user: updatedUser };
  },

  issueToken(user: AuthUser): string {
    const payload: AuthPayload = {
      role: user.role,
      employeeId: user.employeeId,
      employee_id: user.employeeId,
      name: user.name,
      email: user.email,
      shop_id: user.shop_id || '',
      shop_name: user.shop_name || '',
      must_change_password: Boolean(user.mustChangePassword),
      mustChangePassword: Boolean(user.mustChangePassword),
      isTemporaryPassword: Boolean(user.isTemporaryPassword),
      ...(user.role === 'delivery_person'
        ? {
            deliver_agent_id: user.employeeId,
            delivery_id: user.employeeId,
            delivery_full_name: user.name,
            delivery_email: user.email,
          }
        : {
            executor_id: user.employeeId,
            provider_id: user.employeeId,
            provider_name: user.name,
            provider_email: user.email,
          }),
    };

    return jwt.sign(payload, env.jwtSecret, {
      expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'],
    });
  },
};

