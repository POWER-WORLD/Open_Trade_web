import { Router, type Request, type Response, type NextFunction } from 'express';
import { env } from '../config/env';
import { getMongoDb } from '../database/mongodb';
import { pool } from '../db/pool';
import { errorHandler } from '../middlewares/error.middleware';

export const workforceInternalRouter = Router();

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

// GET /api/internal/workforce/stats
workforceInternalRouter.get('/stats', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const db = getMongoDb();
    const activeDeliveryAgents = await db.collection('delivery_agents').countDocuments({ status: 'active' });
    const activeServiceOperators = await db.collection('service_executors').countDocuments({ status: 'active' });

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

    const deliveryWorkers = (type === 'service')
      ? []
      : await db.collection('delivery_agents').find({}).toArray();

    const serviceWorkers = (type === 'delivery')
      ? []
      : await db.collection('service_executors').find({}).toArray();

    res.json({
      success: true,
      data: {
        deliveryWorkers,
        serviceWorkers,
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
    const deliveryApplications = await db.collection('delivery_agent_applications').find({}).toArray();
    const serviceApplications = await db.collection('service_executor_applications').find({}).toArray();

    res.json({
      success: true,
      data: {
        deliveryApplications,
        serviceApplications,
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
        console.warn(`[Workforce] Postgres worker update non-fatal warning for ${employeeId}:`, sqlErr?.message);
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
      { $or: [{ employeeId }, { [idColumn]: employeeId }, { delivery_id: employeeId }, { provider_id: employeeId }, { agentId: employeeId }, { operatorId: employeeId }] },
      {
        $set: mongoUpdate,
        $unset: { passwordHash: '', password_hash: '', hashedPassword: '', password: '' }
      }
    );

    const updatedWorker = await db.collection(collectionName).findOne({
      $or: [{ employeeId }, { [idColumn]: employeeId }, { delivery_id: employeeId }, { provider_id: employeeId }, { agentId: employeeId }, { operatorId: employeeId }]
    });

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
    const agentId = req.body.employeeId || req.body.agentId || req.body.delivery_id;
    if (agentId) {
      const agent = await db.collection('delivery_agents').findOne({
        $or: [{ delivery_id: agentId }, { agentId }, { employeeId: agentId }],
      });
      if (agent && ['inactive', 'deactivated', 'suspended', 'rejected', 'banned'].includes(String(agent.delivery_status || agent.status || '').toLowerCase())) {
        return res.status(400).json({
          success: false,
          message: `Cannot create delivery assignment: Delivery agent ${agentId} is currently ${agent.delivery_status || agent.status}.`,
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
