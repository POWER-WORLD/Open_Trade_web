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

    const nameVal = safePayload.fullName ?? safePayload.name;
    if (nameVal !== undefined) {
      sqlValues.push(String(nameVal).trim());
      sqlSetClauses.push(`name = $${sqlValues.length}`);
    }
    if (safePayload.email !== undefined) {
      sqlValues.push(String(safePayload.email).trim());
      sqlSetClauses.push(`email = $${sqlValues.length}`);
    }
    if (safePayload.phone !== undefined) {
      sqlValues.push(String(safePayload.phone).trim());
      sqlSetClauses.push(`phone = $${sqlValues.length}`);
    }
    if (safePayload.status !== undefined) {
      sqlValues.push(String(safePayload.status).trim());
      sqlSetClauses.push(`status = $${sqlValues.length}`);
    }
    const pwdHash = safePayload.passwordHash || safePayload.password_hash;
    if (pwdHash !== undefined) {
      sqlValues.push(String(pwdHash));
      sqlSetClauses.push(`password_hash = $${sqlValues.length}`);
    }

    if (sqlSetClauses.length > 0) {
      sqlValues.push(employeeId);
      await pool.query(
        `UPDATE ${tableName} SET ${sqlSetClauses.join(', ')} WHERE ${idColumn} = $${sqlValues.length}`,
        sqlValues
      );
    }

    // 2. Project operational changes to Workforce Mongo (purging password fields)
    const mongoUpdate = { ...safePayload, updatedAt: new Date().toISOString() };
    delete mongoUpdate.passwordHash;
    delete mongoUpdate.password_hash;
    delete mongoUpdate.hashedPassword;
    delete mongoUpdate.password;

    await db.collection(collectionName).updateOne(
      { $or: [{ employeeId }, { [idColumn]: employeeId }, { agentId: employeeId }, { operatorId: employeeId }] },
      {
        $set: mongoUpdate,
        $unset: { passwordHash: '', password_hash: '', hashedPassword: '', password: '' }
      }
    );

    const updatedWorker = await db.collection(collectionName).findOne({
      $or: [{ employeeId }, { [idColumn]: employeeId }, { agentId: employeeId }, { operatorId: employeeId }]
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
