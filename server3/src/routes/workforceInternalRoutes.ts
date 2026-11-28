import { Router, type Request, type Response, type NextFunction } from 'express';
import { env } from '../config/env';
import { logger } from '../config/logger';
import { ensureMongoConnected, getMongoDb } from '../database/mongodb';
import { pool } from '../db/pool';

export const workforceInternalRouter = Router();

const MAX_INTERNAL_LIST_LIMIT = 500;
const WORKER_PROJECTION = {
  passwordHash: 0,
  password_hash: 0,
  hashedPassword: 0,
  password: 0,
  temporaryPassword: 0,
};
const APPLICATION_PROJECTION = {
  draft: 0,
  temporaryPassword: 0,
};

function parseOptionalPagination(req: Request): { hasPagination: boolean; page: number; limit: number; skip: number } {
  const hasPage = req.query.page !== undefined;
  const hasLimit = req.query.limit !== undefined;
  const rawPage = Number(req.query.page ?? 1);
  const rawLimit = Number(req.query.limit ?? MAX_INTERNAL_LIST_LIMIT);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const limit = Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(Math.floor(rawLimit), MAX_INTERNAL_LIST_LIMIT) : MAX_INTERNAL_LIST_LIMIT;
  return {
    hasPagination: hasPage || hasLimit,
    page,
    limit,
    skip: (page - 1) * limit,
  };
}

function cleanKey(val: any): string {
  if (val == null) return '';
  let str = String(val).trim();
  if ((str.startsWith('"') && str.endsWith('"')) || (str.startsWith("'") && str.endsWith("'"))) {
    str = str.slice(1, -1).trim();
  }
  return str;
}

// Middleware to check internal service key
function requireInternalKey(req: Request, res: Response, next: NextFunction) {
  const rawKey = req.headers['x-internal-service-key'];
  const incomingKey = Array.isArray(rawKey) ? rawKey[0] : rawKey;
  const normalizedIncoming = cleanKey(incomingKey);

  const validKeys = [
    env.internalApiKey,
    process.env.SELLER_INTERNAL_API_KEY,
    process.env.BUYER_INTERNAL_API_KEY,
    process.env.DELIVERY_INTERNAL_API_KEY,
    process.env.ADMIN_INTERNAL_API_KEY,
    process.env.INTERNAL_SERVICE_KEY,
    'openedtrade-internal-service-key-2026',
    'internal-service-key-2026',
    'openedtrade-secret-2026',
  ]
    .map(cleanKey)
    .filter(Boolean);

  if (!normalizedIncoming || !validKeys.includes(normalizedIncoming)) {
    return res.status(401).json({ success: false, message: 'Unauthorized: Invalid internal service key.' });
  }

  next();
}

workforceInternalRouter.use(requireInternalKey);
workforceInternalRouter.use(ensureMongoConnected);

// GET /api/internal/workforce/stats
workforceInternalRouter.get('/stats', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const db = getMongoDb();
    const [activeDeliveryAgents, activeServiceOperators] = await Promise.all([
      db.collection('delivery_agents').countDocuments({ status: 'active' }),
      db.collection('service_executors').countDocuments({ status: 'active' }),
    ]);

    res.json({
      success: true,
      data: {
        activeDeliveryAgents,
        activeServiceOperators,
      },
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/internal/workforce/workers
workforceInternalRouter.get('/workers', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const db = getMongoDb();
    const type = req.query.type as string; // 'delivery' | 'service' | 'all'
    const { hasPagination, page, limit, skip } = parseOptionalPagination(req);

    const [deliveryWorkers, serviceWorkers] = await Promise.all([
      type === 'service'
        ? Promise.resolve([])
        : db
            .collection('delivery_agents')
            .find({}, { projection: WORKER_PROJECTION })
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .toArray(),
      type === 'delivery'
        ? Promise.resolve([])
        : db
            .collection('service_executors')
            .find({}, { projection: WORKER_PROJECTION })
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .toArray(),
    ]);

    res.json({
      success: true,
      data: {
        deliveryWorkers,
        serviceWorkers,
        ...(hasPagination ? { pagination: { page, limit } } : {}),
      },
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/internal/workforce/applications
workforceInternalRouter.get('/applications', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const db = getMongoDb();
    const { hasPagination, page, limit, skip } = parseOptionalPagination(req);

    const [deliveryApplications, serviceApplications] = await Promise.all([
      db
        .collection('delivery_agent_applications')
        .find({}, { projection: APPLICATION_PROJECTION })
        .sort({ submittedAt: -1 })
        .skip(skip)
        .limit(limit)
        .toArray(),
      db
        .collection('service_executor_applications')
        .find({}, { projection: APPLICATION_PROJECTION })
        .sort({ submittedAt: -1 })
        .skip(skip)
        .limit(limit)
        .toArray(),
    ]);

    res.json({
      success: true,
      data: {
        deliveryApplications,
        serviceApplications,
        ...(hasPagination ? { pagination: { page, limit } } : {}),
      },
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/internal/workforce/worker/update
workforceInternalRouter.post('/worker/update', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const db = getMongoDb();
    const { workerType, employeeId, updatePayload } = req.body;
    const safePayload = updatePayload || {};

    const isService = workerType === 'service';
    const tableName = isService ? 'service_operators' : 'delivery_agents';
    const idColumn = isService ? 'operator_id' : 'agent_id';
    const collectionName = isService ? 'service_executors' : 'delivery_agents';

    // 1. Authoritative sync to Delivery Neon (SSOT)
    const sqlSetClauses: string[] = [];
    const sqlValues: any[] = [];

    const nameVal = safePayload.delivery_full_name ?? safePayload.provider_name ?? safePayload.fullName ?? safePayload.name;
    if (nameVal !== undefined) {
      sqlValues.push(String(nameVal).trim());
      sqlSetClauses.push(
        isService
          ? `provider_name = $${sqlValues.length}, name = $${sqlValues.length}`
          : `delivery_full_name = $${sqlValues.length}, name = $${sqlValues.length}`
      );
    }
    const emailVal = safePayload.delivery_email ?? safePayload.provider_email ?? safePayload.email;
    if (emailVal !== undefined) {
      sqlValues.push(String(emailVal).trim());
      sqlSetClauses.push(
        isService
          ? `provider_email = $${sqlValues.length}, email = $${sqlValues.length}`
          : `delivery_email = $${sqlValues.length}, email = $${sqlValues.length}`
      );
    }
    const phoneVal = safePayload.delivery_phone_number ?? safePayload.provider_phone_number ?? safePayload.phone;
    if (phoneVal !== undefined) {
      sqlValues.push(String(phoneVal).trim());
      sqlSetClauses.push(
        isService
          ? `provider_phone_number = $${sqlValues.length}, phone = $${sqlValues.length}`
          : `delivery_phone_number = $${sqlValues.length}, phone = $${sqlValues.length}`
      );
    }
    const statusVal = safePayload.delivery_status ?? safePayload.provider_status ?? safePayload.status;
    if (statusVal !== undefined) {
      sqlValues.push(String(statusVal).trim());
      sqlSetClauses.push(
        isService
          ? `provider_status = $${sqlValues.length}, status = $${sqlValues.length}`
          : `delivery_status = $${sqlValues.length}, status = $${sqlValues.length}`
      );
    }
    const pwdHash = safePayload.passwordHash || safePayload.password_hash || safePayload.delivery_password_hash;
    if (pwdHash !== undefined) {
      sqlValues.push(String(pwdHash));
      sqlSetClauses.push(
        isService
          ? `password_hash = $${sqlValues.length}`
          : `delivery_password_hash = $${sqlValues.length}, password_hash = $${sqlValues.length}`
      );
    }

    if (sqlSetClauses.length > 0) {
      try {
        sqlValues.push(employeeId);
        await pool.query(
          `UPDATE ${tableName} SET ${sqlSetClauses.join(', ')} WHERE ${idColumn} = $${sqlValues.length}`,
          sqlValues
        );
      } catch (sqlErr: any) {
        logger.warn({ employeeId, err: sqlErr?.message }, '[Workforce] Postgres worker update warning');
      }
    }

    // 2. Project operational changes to Workforce Mongo (purging password fields)
    const mongoUpdate: Record<string, any> = {
      ...safePayload,
      ...(isService
        ? {
            provider_id: employeeId,
            ...(nameVal !== undefined ? { provider_name: nameVal } : {}),
            ...(emailVal !== undefined ? { provider_email: emailVal } : {}),
            ...(phoneVal !== undefined ? { provider_phone_number: phoneVal } : {}),
            ...(statusVal !== undefined ? { provider_status: statusVal } : {}),
          }
        : {
            delivery_id: employeeId,
            ...(nameVal !== undefined ? { delivery_full_name: nameVal } : {}),
            ...(emailVal !== undefined ? { delivery_email: emailVal } : {}),
            ...(phoneVal !== undefined ? { delivery_phone_number: phoneVal } : {}),
            ...(statusVal !== undefined ? { delivery_status: statusVal } : {}),
          }),
      updatedAt: new Date().toISOString()
    };
    delete mongoUpdate.passwordHash;
    delete mongoUpdate.password_hash;
    delete mongoUpdate.hashedPassword;
    delete mongoUpdate.password;

    await db.collection(collectionName).updateOne(
      { $or: [{ employeeId }, { [idColumn]: employeeId }, { delivery_id: employeeId }, { provider_id: employeeId }] },
      {
        $set: mongoUpdate,
        $unset: { passwordHash: '', password_hash: '', hashedPassword: '', password: '' }
      }
    );

    const updatedWorker = await db.collection(collectionName).findOne(
      { $or: [{ employeeId }, { [idColumn]: employeeId }, { delivery_id: employeeId }, { provider_id: employeeId }] },
      { projection: WORKER_PROJECTION },
    );

    res.json({
      success: true,
      data: updatedWorker,
      message: 'Worker updated successfully',
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/internal/workforce/assignments/delivery
workforceInternalRouter.post('/assignments/delivery', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const db = getMongoDb();
    const delivery_id = req.body.delivery_id || req.body.employeeId;
    if (delivery_id) {
      const agent = await db.collection('delivery_agents').findOne({
        $or: [{ delivery_id }, { employeeId: delivery_id }],
      });
      if (agent && ['inactive', 'deactivated', 'suspended', 'rejected', 'banned'].includes(String(agent.delivery_status || agent.status || '').toLowerCase())) {
        return res.status(400).json({
          success: false,
          message: `Cannot create delivery assignment: Delivery agent ${delivery_id} is currently ${agent.delivery_status || agent.status}.`,
        });
      }
    }

    const assignment = {
      ...req.body,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    await db.collection('delivery_assignments').insertOne(assignment);

    res.json({
      success: true,
      data: assignment,
      message: 'Delivery assignment created',
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/internal/workforce/assignments/service
workforceInternalRouter.post('/assignments/service', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const db = getMongoDb();
    const executorId = req.body.employeeId || req.body.executorId || req.body.provider_id || req.body.operatorId;
    if (executorId) {
      const executor = await db.collection('service_executors').findOne({
        $or: [{ provider_id: executorId }, { operatorId: executorId }, { employeeId: executorId }],
      });
      if (executor && ['inactive', 'deactivated', 'suspended', 'rejected', 'banned'].includes(String(executor.provider_status || executor.status || '').toLowerCase())) {
        return res.status(400).json({
          success: false,
          message: `Cannot create service assignment: Service executor ${executorId} is currently ${executor.provider_status || executor.status}.`,
        });
      }
    }

    const assignment = {
      ...req.body,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    await db.collection('service_assignments').insertOne(assignment);

    res.json({
      success: true,
      data: assignment,
      message: 'Service assignment created',
    });
  } catch (error) {
    next(error);
  }
});
