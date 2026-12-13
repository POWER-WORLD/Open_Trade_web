import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';

import { env } from '../../config/env';
import { logger } from '../../config/logger';
import { pool, queryOne } from '../../db/pool';
import { getMongoDb } from '../../database/mongodb';
import { AppError } from '../../utils/appError';
import type { AuthPayload, AuthRole, TokenScope } from '../../types/auth';
import { verifyPassword, hashPassword } from '../../utils/password';

const CONSUMED_TEMP_PASSWORD_SENTINEL = '!TEMP_CONSUMED!';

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
  mustChangePassword: boolean;
  isTemporaryPassword: boolean;
  passwordResetRequired: boolean;
  tokenScope: TokenScope;
};

function normalizeRoleInput(role?: string): AuthRole | undefined {
  if (!role) return undefined;
  if (role === 'delivery_person' || role === 'delivery-agent') return 'delivery_person';
  if (role === 'service_operator' || role === 'service-executor') return 'service_operator';
  return undefined;
}

async function findDeliveryAgentPg(identifier: string): Promise<DeliveryAgentRow | null> {
  return queryOne<DeliveryAgentRow>(
    `SELECT id, agent_id, name, email, phone, password_hash, status
     FROM delivery_agents
     WHERE agent_id = $1 OR delivery_id = $1 OR LOWER(email) = LOWER($1)
     LIMIT 1`,
    [identifier],
  );
}

async function findServiceOperatorPg(identifier: string): Promise<ServiceOperatorRow | null> {
  return queryOne<ServiceOperatorRow>(
    `SELECT id, operator_id, name, email, phone, password_hash, status
     FROM service_operators
     WHERE operator_id = $1 OR provider_id = $1 OR LOWER(email) = LOWER($1)
     LIMIT 1`,
    [identifier],
  );
}

async function findWorkerInMongo(role: AuthRole, identifier: string, email?: string) {
  const db = getMongoDb();
  const isDelivery = role === 'delivery_person';
  const workerCol = isDelivery ? 'delivery_agents' : 'service_executors';
  const emailRegex = buildCaseInsensitiveExactRegex(email || identifier);
  const idClean = identifier.trim();

  return db.collection(workerCol).findOne({
    $or: isDelivery
      ? [
          { delivery_id: idClean },
          { deliver_agent_id: idClean },
          { employeeId: idClean },
          { agentId: idClean },
          { agent_id: idClean },
          { email: emailRegex },
          { delivery_email: emailRegex },
          { deliver_agent_email: emailRegex },
        ]
      : [
          { operatorId: idClean },
          { operator_id: idClean },
          { provider_id: idClean },
          { employeeId: idClean },
          { executor_id: idClean },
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
  if (['suspended', 'blocked', 'banned', 'deactivated'].includes(normalized)) {
    return new AppError(403, `Account is ${normalized}.`, { status: normalized });
  }
  return new AppError(401, 'Invalid credentials.');
}

function ensureActiveStatus(status: string) {
  if (status.toLowerCase() !== 'active') {
    throw getStatusError(status);
  }
}

async function getWorkerContext(
  role: AuthRole,
  identifier: string,
  email?: string,
): Promise<{ mustChangePassword: boolean; tempPasswordUsed: boolean; shop_id: string; shop_name: string }> {
  try {
    const mongo = getMongoDb();
    const isDelivery = role === 'delivery_person';
    const appCol = isDelivery ? 'delivery_agent_applications' : 'service_executor_applications';
    const emailRegex = buildCaseInsensitiveExactRegex(email || identifier);

    const [worker, app] = await Promise.all([
      findWorkerInMongo(role, identifier, email),
      mongo.collection(appCol).findOne(
        { $or: [{ applicationId: identifier }, { employeeId: identifier }, { email: emailRegex }] },
        { projection: { mustChangePassword: 1, must_change_password: 1, isTemporaryPassword: 1, shop_id: 1, shop_name: 1 } },
      ),
    ]);

    const shop_id = String(worker?.shop_id || app?.shop_id || '');
    const shop_name = String(worker?.shop_name || app?.shop_name || '');

    if (worker) {
      const mustChange =
        worker.must_change_password === true ||
        worker.mustChangePassword === true ||
        worker.isTemporaryPassword === true;
      const tempUsed = worker.tempPasswordUsed === true || Number(worker.tempPasswordUsedCount ?? 0) > 0;
      if (mustChange) {
        return { mustChangePassword: true, tempPasswordUsed: tempUsed, shop_id, shop_name };
      }
      if (worker.must_change_password === false || worker.mustChangePassword === false) {
        return { mustChangePassword: false, tempPasswordUsed: tempUsed, shop_id, shop_name };
      }
    }

    if (app) {
      const appMustChange =
        app.must_change_password === true ||
        app.mustChangePassword === true ||
        app.isTemporaryPassword === true;
      return { mustChangePassword: appMustChange, tempPasswordUsed: false, shop_id, shop_name };
    }

    return { mustChangePassword: false, tempPasswordUsed: false, shop_id, shop_name };
  } catch (err: any) {
    logger.warn({ err: err?.message }, '[authService] Error checking worker context');
    return { mustChangePassword: false, tempPasswordUsed: false, shop_id: '', shop_name: '' };
  }
}

function buildAuthUser(
  role: AuthRole,
  record: DeliveryAgentRow | ServiceOperatorRow,
  context: { mustChangePassword: boolean; shop_id: string; shop_name: string },
): AuthUser {
  const isDelivery = role === 'delivery_person';
  const employeeId = isDelivery
    ? String((record as DeliveryAgentRow).agent_id)
    : String((record as ServiceOperatorRow).operator_id);
  const mustChange = Boolean(context.mustChangePassword);
  const tokenScope: TokenScope = mustChange ? 'password_reset_only' : 'full_access';

  if (isDelivery) {
    const agent = record as DeliveryAgentRow;
    return {
      role,
      delivery_id: agent.agent_id,
      delivery_full_name: agent.name,
      delivery_email: agent.email,
      delivery_status: agent.status,
      shop_id: context.shop_id,
      shop_name: context.shop_name,
      employeeId: agent.agent_id,
      dbId: agent.id,
      name: agent.name,
      email: agent.email,
      status: agent.status,
      mustChangePassword: mustChange,
      isTemporaryPassword: mustChange,
      passwordResetRequired: mustChange,
      tokenScope,
    };
  }

  const operator = record as ServiceOperatorRow;
  return {
    role,
    shop_id: context.shop_id,
    shop_name: context.shop_name,
    employeeId: operator.operator_id,
    dbId: operator.id,
    name: operator.name,
    email: operator.email,
    status: operator.status,
    mustChangePassword: mustChange,
    isTemporaryPassword: mustChange,
    passwordResetRequired: mustChange,
    tokenScope,
  };
}

async function consumeSingleUseTempPassword(
  role: AuthRole,
  employeeId: string,
  mongoWorker: any,
  candidateHash: string,
): Promise<void> {
  const mongo = getMongoDb();
  const isDelivery = role === 'delivery_person';
  const workerCol = isDelivery ? 'delivery_agents' : 'service_executors';
  const appCol = isDelivery ? 'delivery_agent_applications' : 'service_executor_applications';
  const nowIso = new Date().toISOString();

  if (mongoWorker?._id) {
    const updated = await mongo.collection(workerCol).findOneAndUpdate(
      {
        _id: mongoWorker._id,
        tempPasswordUsed: { $ne: true },
      },
      {
        $set: {
          tempPasswordUsed: true,
          tempPasswordUsedAt: nowIso,
          tempPasswordUsedCount: 1,
          consumedTempPasswordHash: candidateHash,
          mustChangePassword: true,
          must_change_password: true,
          lastLoginAt: nowIso,
          updatedAt: nowIso,
        },
        $unset: {
          tempPasswordHash: '',
          temporaryPassword: '',
          passwordHash: '',
          password_hash: '',
          hashedPassword: '',
          password: '',
        },
      },
      { returnDocument: 'after' },
    );

    if (!updated) {
      throw new AppError(
        403,
        'Single-use temporary password has already been used. Please complete your password update or request a new temporary password from your seller.',
        { code: 'TEMP_PASSWORD_ALREADY_USED' },
      );
    }
  }

  await Promise.allSettled([
    isDelivery
      ? pool.query(
          `UPDATE delivery_agents SET password_hash = $1, delivery_password_hash = $1 WHERE agent_id = $2 OR delivery_id = $2`,
          [CONSUMED_TEMP_PASSWORD_SENTINEL, employeeId],
        )
      : pool.query(
          `UPDATE service_operators SET password_hash = $1 WHERE operator_id = $2 OR provider_id = $2`,
          [CONSUMED_TEMP_PASSWORD_SENTINEL, employeeId],
        ),
    mongo.collection(appCol).updateOne(
      { employeeId },
      {
        $set: { tempPasswordUsed: true, tempPasswordUsedCount: 1, updatedAt: nowIso },
        $unset: { temporaryPassword: '', tempPasswordHash: '' },
      },
    ),
  ]);
}

async function resolveOrSelfHealWorker(role: AuthRole, identifier: string): Promise<{
  pgRecord: DeliveryAgentRow | ServiceOperatorRow;
  mongoWorker: any;
}> {
  const isDelivery = role === 'delivery_person';
  const pgExisting = isDelivery
    ? await findDeliveryAgentPg(identifier)
    : await findServiceOperatorPg(identifier);

  if (pgExisting) {
    const mongoWorker = await findWorkerInMongo(role, isDelivery ? (pgExisting as DeliveryAgentRow).agent_id : (pgExisting as ServiceOperatorRow).operator_id, pgExisting.email);
    return { pgRecord: pgExisting, mongoWorker };
  }

  // Self-heal from MongoDB if Postgres record wasn't created yet
  const mongoWorker = await findWorkerInMongo(role, identifier);
  if (!mongoWorker) {
    throw new AppError(401, 'Invalid credentials.');
  }

  const workerStatus = String(
    mongoWorker.deliver_agent_status || mongoWorker.delivery_status || mongoWorker.provider_status || mongoWorker.status || 'active',
  );
  ensureActiveStatus(workerStatus);

  const candidateHash = String(
    mongoWorker.tempPasswordHash || mongoWorker.passwordHash || mongoWorker.hashedPassword || '',
  );
  const employeeId = String(
    isDelivery
      ? mongoWorker.deliver_agent_id || mongoWorker.delivery_id || mongoWorker.agentId || mongoWorker.employeeId
      : mongoWorker.provider_id || mongoWorker.executor_id || mongoWorker.operatorId || mongoWorker.employeeId,
  );
  const uuid = String(mongoWorker._id || crypto.randomUUID());
  const name = String(
    isDelivery
      ? mongoWorker.deliver_agent_full_name || mongoWorker.delivery_full_name || mongoWorker.fullName || mongoWorker.name || 'Delivery Agent'
      : mongoWorker.provider_name || mongoWorker.fullName || mongoWorker.name || 'Service Executor',
  );
  const email = String(
    isDelivery
      ? mongoWorker.deliver_agent_email || mongoWorker.delivery_email || mongoWorker.email || ''
      : mongoWorker.provider_email || mongoWorker.email || '',
  );
  const phone = String(
    isDelivery
      ? mongoWorker.deliver_agent_phone || mongoWorker.delivery_phone_number || mongoWorker.phone || ''
      : mongoWorker.provider_phone_number || mongoWorker.phone || '',
  );

  if (candidateHash) {
    if (isDelivery) {
      await pool.query(
        `INSERT INTO delivery_agents (id, agent_id, delivery_id, name, delivery_full_name, email, delivery_email, phone, delivery_phone_number, password_hash, delivery_password_hash, status, delivery_status, created_at)
         VALUES ($1, $2, $2, $3, $3, $4, $4, $5, $5, $6, $6, $7, $7, NOW())
         ON CONFLICT (agent_id) DO NOTHING`,
        [uuid, employeeId, name, email, phone, candidateHash, workerStatus],
      );
    } else {
      await pool.query(
        `INSERT INTO service_operators (id, operator_id, provider_id, name, provider_name, email, provider_email, phone, provider_phone_number, password_hash, status, provider_status, created_at)
         VALUES ($1, $2, $2, $3, $3, $4, $4, $5, $5, $6, $7, $7, NOW())
         ON CONFLICT (operator_id) DO NOTHING`,
        [uuid, employeeId, name, email, phone, candidateHash, workerStatus],
      );
    }
  }

  const pgRecord: DeliveryAgentRow | ServiceOperatorRow = isDelivery
    ? { id: uuid, agent_id: employeeId, name, email, phone, password_hash: candidateHash, status: workerStatus }
    : { id: uuid, operator_id: employeeId, name, email, phone, password_hash: candidateHash, status: workerStatus };

  return { pgRecord, mongoWorker };
}

export const authService = {
  async authenticate(role: AuthRole, identifier: string, password: string): Promise<AuthUser> {
    const isDelivery = role === 'delivery_person';
    const { pgRecord, mongoWorker } = await resolveOrSelfHealWorker(role, identifier);
    ensureActiveStatus(pgRecord.status);

    const employeeId = isDelivery
      ? String((pgRecord as DeliveryAgentRow).agent_id)
      : String((pgRecord as ServiceOperatorRow).operator_id);
    const context = await getWorkerContext(role, employeeId, pgRecord.email);

    if (context.mustChangePassword) {
      if (context.tempPasswordUsed) {
        throw new AppError(
          403,
          'Single-use temporary password has already been used. Please complete your password update or ask your seller to re-issue a new temporary password.',
          { code: 'TEMP_PASSWORD_ALREADY_USED' },
        );
      }

      const storedHash = String(
        mongoWorker?.tempPasswordHash ||
          (pgRecord.password_hash && pgRecord.password_hash !== CONSUMED_TEMP_PASSWORD_SENTINEL ? pgRecord.password_hash : '') ||
          mongoWorker?.passwordHash ||
          mongoWorker?.hashedPassword ||
          '',
      );

      let valid = false;
      if (storedHash) {
        valid = await verifyPassword(password, storedHash);
      } else if (mongoWorker?.temporaryPassword) {
        const a = Buffer.from(String(mongoWorker.temporaryPassword).trim(), 'utf8');
        const b = Buffer.from(String(password).trim(), 'utf8');
        valid = a.length === b.length && crypto.timingSafeEqual(a, b);
      }

      if (!valid) {
        throw new AppError(401, 'Invalid credentials.');
      }

      const hashToPreserve = storedHash || (await hashPassword(password));
      await consumeSingleUseTempPassword(role, employeeId, mongoWorker, hashToPreserve);
      return buildAuthUser(role, pgRecord, context);
    }

    if (!pgRecord.password_hash || pgRecord.password_hash === CONSUMED_TEMP_PASSWORD_SENTINEL) {
      throw new AppError(
        403,
        'Password reset is required before login. Ask your seller to re-issue a temporary password.',
        { code: 'TEMP_PASSWORD_ALREADY_USED' },
      );
    }

    const ok = await verifyPassword(password, pgRecord.password_hash);
    if (!ok) {
      throw new AppError(401, 'Invalid credentials.');
    }

    if (mongoWorker?._id) {
      const workerCol = isDelivery ? 'delivery_agents' : 'service_executors';
      await getMongoDb()
        .collection(workerCol)
        .updateOne({ _id: mongoWorker._id }, { $set: { lastLoginAt: new Date().toISOString() } })
        .catch(() => {});
    }

    return buildAuthUser(role, pgRecord, context);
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
    auth?: AuthPayload | null;
    identifier?: string;
    currentPassword?: string;
    newPassword: string;
    role?: string;
  }): Promise<{ token: string; user: AuthUser }> {
    const newPassword = String(input.newPassword || '');
    if (!newPassword || newPassword.length < 6) {
      throw new AppError(400, 'New password must be at least 6 characters.');
    }

    const auth = input.auth || null;
    const requestedRole = normalizeRoleInput(input.role) || auth?.role;
    const identifier = String(auth?.employeeId || input.identifier || '').trim();
    const currentPassword = input.currentPassword !== undefined ? String(input.currentPassword) : '';

    if (!identifier) {
      throw new AppError(400, 'Employee ID, email, or an active session token is required.');
    }
    if (!auth && !currentPassword) {
      throw new AppError(400, 'Current temporary password is required.');
    }
    if (currentPassword && newPassword === currentPassword) {
      throw new AppError(400, 'New password must be different from your current temporary password.');
    }

    let resolvedRole: AuthRole | null = requestedRole || null;
    let pgRecord: DeliveryAgentRow | ServiceOperatorRow | null = null;
    let mongoWorker: any = null;

    if (resolvedRole) {
      const found = await resolveOrSelfHealWorker(resolvedRole, identifier);
      pgRecord = found.pgRecord;
      mongoWorker = found.mongoWorker;
    } else {
      try {
        const foundDelivery = await resolveOrSelfHealWorker('delivery_person', identifier);
        resolvedRole = 'delivery_person';
        pgRecord = foundDelivery.pgRecord;
        mongoWorker = foundDelivery.mongoWorker;
      } catch {
        const foundExec = await resolveOrSelfHealWorker('service_operator', identifier);
        resolvedRole = 'service_operator';
        pgRecord = foundExec.pgRecord;
        mongoWorker = foundExec.mongoWorker;
      }
    }

    if (!pgRecord || !resolvedRole) {
      throw new AppError(404, 'Worker account not found.');
    }
    ensureActiveStatus(pgRecord.status);

    const employeeId =
      resolvedRole === 'delivery_person'
        ? String((pgRecord as DeliveryAgentRow).agent_id)
        : String((pgRecord as ServiceOperatorRow).operator_id);

    // Verify credentials:
    // - If Bearer token is present and matches this employeeId, it proves possession of the single-use login session.
    // - If currentPassword is also passed (or no Bearer token is passed), verify against temp/consumed/permanent hash.
    const tokenMatchesWorker = Boolean(
      auth && (auth.employeeId === employeeId || auth.email?.toLowerCase() === pgRecord.email?.toLowerCase()),
    );

    if (!tokenMatchesWorker || currentPassword) {
      if (!currentPassword) {
        throw new AppError(401, 'Current password is required.');
      }

      const candidateHash = String(
        mongoWorker?.consumedTempPasswordHash ||
          mongoWorker?.tempPasswordHash ||
          (pgRecord.password_hash && pgRecord.password_hash !== CONSUMED_TEMP_PASSWORD_SENTINEL ? pgRecord.password_hash : '') ||
          '',
      );

      let verified = false;
      if (candidateHash) {
        verified = await verifyPassword(currentPassword, candidateHash);
      } else if (mongoWorker?.temporaryPassword) {
        const a = Buffer.from(String(mongoWorker.temporaryPassword).trim(), 'utf8');
        const b = Buffer.from(currentPassword.trim(), 'utf8');
        verified = a.length === b.length && crypto.timingSafeEqual(a, b);
      }

      if (!verified) {
        throw new AppError(401, 'Current password is incorrect.');
      }
    }

    const newHash = await hashPassword(newPassword);
    const mongo = getMongoDb();
    const isDelivery = resolvedRole === 'delivery_person';
    const workerCol = isDelivery ? 'delivery_agents' : 'service_executors';
    const appCol = isDelivery ? 'delivery_agent_applications' : 'service_executor_applications';
    const nowIso = new Date().toISOString();

    const pgUpdate = isDelivery
      ? pool.query(
          `UPDATE delivery_agents
           SET password_hash = $1, delivery_password_hash = $1
           WHERE agent_id = $2 OR delivery_id = $2 OR LOWER(email) = LOWER($3)`,
          [newHash, employeeId, pgRecord.email],
        )
      : pool.query(
          `UPDATE service_operators
           SET password_hash = $1
           WHERE operator_id = $2 OR provider_id = $2 OR LOWER(email) = LOWER($3)`,
          [newHash, employeeId, pgRecord.email],
        );

    await Promise.all([
      pgUpdate,
      mongo.collection(workerCol).updateOne(
        mongoWorker?._id ? { _id: mongoWorker._id } : { employeeId },
        {
          $set: {
            must_change_password: false,
            mustChangePassword: false,
            isTemporaryPassword: false,
            tempPasswordUsed: true,
            tempPasswordUsedCount: 1,
            passwordUpdatedAt: nowIso,
            updatedAt: nowIso,
          },
          $unset: {
            passwordHash: '',
            password_hash: '',
            hashedPassword: '',
            password: '',
            temporaryPassword: '',
            tempPasswordHash: '',
            consumedTempPasswordHash: '',
          },
        },
      ),
      mongo.collection(appCol).updateOne(
        { $or: [{ employeeId }, { email: buildCaseInsensitiveExactRegex(pgRecord.email) }] },
        {
          $set: {
            must_change_password: false,
            mustChangePassword: false,
            isTemporaryPassword: false,
            tempPasswordUsed: true,
            passwordUpdatedAt: nowIso,
            updatedAt: nowIso,
          },
          $unset: {
            temporaryPassword: '',
            tempPasswordHash: '',
          },
        },
      ),
    ]);

    const context = await getWorkerContext(resolvedRole, employeeId, pgRecord.email);
    const updatedUser = buildAuthUser(resolvedRole, pgRecord, {
      ...context,
      mustChangePassword: false,
    });
    const token = this.issueToken(updatedUser);
    return { token, user: updatedUser };
  },

  async getSessionProfile(auth: AuthPayload) {
    const context = await getWorkerContext(auth.role, auth.employeeId, auth.email);
    const isRestrictedToken =
      auth.scope === 'password_reset_only' ||
      auth.tokenScope === 'password_reset_only' ||
      auth.mustChangePassword === true ||
      auth.must_change_password === true;
    const mustChange = Boolean(context.mustChangePassword || isRestrictedToken);
    const tokenScope: TokenScope = mustChange ? 'password_reset_only' : 'full_access';

    return {
      ...auth,
      shop_id: context.shop_id || auth.shop_id || '',
      shop_name: context.shop_name || auth.shop_name || '',
      mustChangePassword: mustChange,
      must_change_password: mustChange,
      passwordResetRequired: mustChange,
      isTemporaryPassword: mustChange,
      scope: tokenScope,
      tokenScope,
    };
  },

  issueToken(user: AuthUser): string {
    const tokenScope: TokenScope = user.mustChangePassword ? 'password_reset_only' : 'full_access';
    const payload: AuthPayload = {
      role: user.role,
      employeeId: user.employeeId,
      employee_id: user.employeeId,
      name: user.name,
      email: user.email,
      shop_id: user.shop_id || '',
      shop_name: user.shop_name || '',
      scope: tokenScope,
      tokenScope,
      must_change_password: Boolean(user.mustChangePassword),
      mustChangePassword: Boolean(user.mustChangePassword),
      passwordResetRequired: Boolean(user.mustChangePassword),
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
      expiresIn: (user.mustChangePassword ? '30m' : env.jwtExpiresIn) as jwt.SignOptions['expiresIn'],
    });
  },
};
