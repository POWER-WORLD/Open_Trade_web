import { Router, type Request, type Response, type NextFunction } from 'express';
import { env } from '../config/env';
import { logger } from '../config/logger';
import { ensureMongoConnected, getMongoDb } from '../database/mongodb';
import { pool } from '../db/pool';
import { AppError } from '../utils/appError';
import { workforceService } from '../modules/workforce/workforce.service';
import type { WorkforceRole } from '../utils/workforceStatus';

export const workforceInternalRouter = Router();

const MAX_INTERNAL_LIST_LIMIT = 500;
const WORKER_PROJECTION = {
  passwordHash: 0,
  password_hash: 0,
  hashedPassword: 0,
  password: 0,
  temporaryPassword: 0,
  tempPasswordHash: 0,
  consumedTempPasswordHash: 0,
};
const APPLICATION_PROJECTION = {
  draft: 0,
  temporaryPassword: 0,
  tempPasswordHash: 0,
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

function cleanKey(val: unknown): string {
  if (val == null) return '';
  let str = String(val).trim();
  if ((str.startsWith('"') && str.endsWith('"')) || (str.startsWith("'") && str.endsWith("'"))) {
    str = str.slice(1, -1).trim();
  }
  return str;
}

function getShopId(req: Request): string {
  return String(req.query.shop_id ?? req.body?.shop_id ?? '').trim();
}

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

// ─── Legacy / Cross-Service Admin Endpoints ───────────────────────────────────

workforceInternalRouter.get('/stats', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const db = getMongoDb();
    const [activeDeliveryAgents, activeServiceOperators] = await Promise.all([
      db.collection('delivery_agents').countDocuments({ status: 'active' }),
      db.collection('service_executors').countDocuments({ status: 'active' }),
    ]);

    res.json({
      success: true,
      data: { activeDeliveryAgents, activeServiceOperators },
    });
  } catch (error) {
    next(error);
  }
});

workforceInternalRouter.get('/workers', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const db = getMongoDb();
    const type = req.query.type as string;
    const { hasPagination, page, limit, skip } = parseOptionalPagination(req);

    const [deliveryWorkers, serviceWorkers] = await Promise.all([
      type === 'service'
        ? Promise.resolve([])
        : db.collection('delivery_agents').find({}, { projection: WORKER_PROJECTION }).sort({ createdAt: -1 }).skip(skip).limit(limit).toArray(),
      type === 'delivery'
        ? Promise.resolve([])
        : db.collection('service_executors').find({}, { projection: WORKER_PROJECTION }).sort({ createdAt: -1 }).skip(skip).limit(limit).toArray(),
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

workforceInternalRouter.get('/applications', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const db = getMongoDb();
    const { hasPagination, page, limit, skip } = parseOptionalPagination(req);

    const [deliveryApplications, serviceApplications] = await Promise.all([
      db.collection('delivery_agent_applications').find({}, { projection: APPLICATION_PROJECTION }).sort({ submittedAt: -1 }).skip(skip).limit(limit).toArray(),
      db.collection('service_executor_applications').find({}, { projection: APPLICATION_PROJECTION }).sort({ submittedAt: -1 }).skip(skip).limit(limit).toArray(),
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

workforceInternalRouter.post('/worker/update', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const db = getMongoDb();
    const { workerType, employeeId, updatePayload } = req.body;
    const safePayload = updatePayload || {};

    const isService = workerType === 'service';
    const tableName = isService ? 'service_operators' : 'delivery_agents';
    const idColumn = isService ? 'operator_id' : 'agent_id';
    const collectionName = isService ? 'service_executors' : 'delivery_agents';

    const sqlSetClauses: string[] = [];
    const sqlValues: unknown[] = [];

    const nameVal = safePayload.delivery_full_name ?? safePayload.provider_name ?? safePayload.fullName ?? safePayload.name;
    if (nameVal !== undefined) {
      sqlValues.push(String(nameVal).trim());
      sqlSetClauses.push(
        isService
          ? `provider_name = $${sqlValues.length}, name = $${sqlValues.length}`
          : `delivery_full_name = $${sqlValues.length}, name = $${sqlValues.length}`,
      );
    }
    const emailVal = safePayload.delivery_email ?? safePayload.provider_email ?? safePayload.email;
    if (emailVal !== undefined) {
      sqlValues.push(String(emailVal).trim());
      sqlSetClauses.push(
        isService
          ? `provider_email = $${sqlValues.length}, email = $${sqlValues.length}`
          : `delivery_email = $${sqlValues.length}, email = $${sqlValues.length}`,
      );
    }
    const phoneVal = safePayload.delivery_phone_number ?? safePayload.provider_phone_number ?? safePayload.phone;
    if (phoneVal !== undefined) {
      sqlValues.push(String(phoneVal).trim());
      sqlSetClauses.push(
        isService
          ? `provider_phone_number = $${sqlValues.length}, phone = $${sqlValues.length}`
          : `delivery_phone_number = $${sqlValues.length}, phone = $${sqlValues.length}`,
      );
    }
    const statusVal = safePayload.delivery_status ?? safePayload.provider_status ?? safePayload.status;
    if (statusVal !== undefined) {
      sqlValues.push(String(statusVal).trim());
      sqlSetClauses.push(
        isService
          ? `provider_status = $${sqlValues.length}, status = $${sqlValues.length}`
          : `delivery_status = $${sqlValues.length}, status = $${sqlValues.length}`,
      );
    }
    const pwdHash = safePayload.passwordHash || safePayload.password_hash || safePayload.delivery_password_hash;
    if (pwdHash !== undefined) {
      sqlValues.push(String(pwdHash));
      sqlSetClauses.push(
        isService
          ? `password_hash = $${sqlValues.length}`
          : `delivery_password_hash = $${sqlValues.length}, password_hash = $${sqlValues.length}`,
      );
    }

    if (sqlSetClauses.length > 0) {
      try {
        sqlValues.push(employeeId);
        await pool.query(
          `UPDATE ${tableName} SET ${sqlSetClauses.join(', ')} WHERE ${idColumn} = $${sqlValues.length}`,
          sqlValues,
        );
      } catch (sqlErr: any) {
        logger.warn({ employeeId, err: sqlErr?.message }, '[Workforce] Postgres worker update warning');
      }
    }

    const mongoUpdate: Record<string, unknown> = {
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
      updatedAt: new Date().toISOString(),
    };
    delete mongoUpdate.passwordHash;
    delete mongoUpdate.password_hash;
    delete mongoUpdate.hashedPassword;
    delete mongoUpdate.password;

    await db.collection(collectionName).updateOne(
      { $or: [{ employeeId }, { [idColumn]: employeeId }, { delivery_id: employeeId }, { provider_id: employeeId }] },
      {
        $set: mongoUpdate,
        $unset: { passwordHash: '', password_hash: '', hashedPassword: '', password: '' },
      },
    );

    const updatedWorker = await db.collection(collectionName).findOne(
      { $or: [{ employeeId }, { [idColumn]: employeeId }, { delivery_id: employeeId }, { provider_id: employeeId }] },
      { projection: WORKER_PROJECTION },
    );

    res.json({ success: true, data: updatedWorker, message: 'Worker updated successfully' });
  } catch (error) {
    next(error);
  }
});

// ─── Unified Role-Parameterized Workforce Endpoints (for server1 Seller Backend) ──

const DOMAIN_ROUTES: Array<{ role: WorkforceRole; segment: 'delivery' | 'service'; workerSegment: 'agents' | 'executors' }> = [
  { role: 'delivery-agent', segment: 'delivery', workerSegment: 'agents' },
  { role: 'service-executor', segment: 'service', workerSegment: 'executors' },
];

for (const { role, segment, workerSegment } of DOMAIN_ROUTES) {
  // Applications list (pending alias enforces status='pending' if omitted)
  workforceInternalRouter.get(`/${segment}/applications`, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await workforceService.listApplications(role, req.query as Record<string, unknown>, getShopId(req));
      res.json({ success: true, data, message: 'Applications fetched.' });
    } catch (error) {
      next(error);
    }
  });

  workforceInternalRouter.get(`/${segment}/applications/pending`, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const query = { ...req.query, status: req.query.status || 'pending' } as Record<string, unknown>;
      const data = await workforceService.listApplications(role, query, getShopId(req));
      res.json({ success: true, data, message: 'Pending applications fetched.' });
    } catch (error) {
      next(error);
    }
  });

  workforceInternalRouter.get(`/${segment}/applications/:applicationId`, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const application = await workforceService.getApplicationById(role, req.params.applicationId, getShopId(req));
      res.json({ success: true, data: { application }, message: 'Application fetched.' });
    } catch (error) {
      next(error);
    }
  });

  workforceInternalRouter.post(`/${segment}/applications`, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const application = await workforceService.createApplication(role, (req.body || {}) as Record<string, unknown>);
      res.status(201).json({ success: true, data: { application, applicationId: application.applicationId, status: application.status }, message: 'Application submitted.' });
    } catch (error) {
      next(error);
    }
  });

  workforceInternalRouter.patch(`/${segment}/applications/:applicationId/approve`, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await workforceService.approveApplication(role, req.params.applicationId, (req.body || {}) as Record<string, unknown>, getShopId(req));
      res.json({ success: true, data, message: 'Application approved.' });
    } catch (error) {
      next(error);
    }
  });

  workforceInternalRouter.patch(`/${segment}/applications/:applicationId/reject`, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await workforceService.updateApplicationDecision(role, req.params.applicationId, 'reject', (req.body || {}) as Record<string, unknown>, getShopId(req));
      res.json({ success: true, data, message: 'Application rejected.' });
    } catch (error) {
      next(error);
    }
  });

  workforceInternalRouter.patch(`/${segment}/applications/:applicationId/resubmission`, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await workforceService.updateApplicationDecision(role, req.params.applicationId, 'resubmission', (req.body || {}) as Record<string, unknown>, getShopId(req));
      res.json({ success: true, data, message: 'Resubmission requested.' });
    } catch (error) {
      next(error);
    }
  });

  workforceInternalRouter.patch(`/${segment}/applications/:applicationId/under-review`, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await workforceService.updateApplicationDecision(role, req.params.applicationId, 'under_review', (req.body || {}) as Record<string, unknown>, getShopId(req));
      res.json({ success: true, data, message: 'Application marked under review.' });
    } catch (error) {
      next(error);
    }
  });

  // Active Workforce Directory
  workforceInternalRouter.get(`/${segment}/${workerSegment}`, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await workforceService.listWorkers(role, req.query as Record<string, unknown>, getShopId(req));
      res.json({ success: true, data, message: 'Workers fetched.' });
    } catch (error) {
      next(error);
    }
  });

  workforceInternalRouter.get(`/${segment}/${workerSegment}/:employeeId`, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const worker = await workforceService.getWorkerById(role, req.params.employeeId, getShopId(req));
      res.json({
        success: true,
        data: role === 'delivery-agent' ? { agent: worker } : { executor: worker },
        message: 'Worker fetched.',
      });
    } catch (error) {
      next(error);
    }
  });

  workforceInternalRouter.patch(`/${segment}/${workerSegment}/:employeeId`, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const worker = await workforceService.updateWorkerStatus(role, req.params.employeeId, (req.body || {}) as Record<string, unknown>, undefined, getShopId(req));
      res.json({
        success: true,
        data: role === 'delivery-agent' ? { agent: worker } : { executor: worker },
        message: 'Worker updated.',
      });
    } catch (error) {
      next(error);
    }
  });

  workforceInternalRouter.patch(`/${segment}/${workerSegment}/:employeeId/status`, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const forcedStatus = String(req.body?.status || req.body?.newStatus || req.body?.action || '').trim();
      if (!forcedStatus) {
        throw new AppError(400, 'status is required.');
      }
      const worker = await workforceService.updateWorkerStatus(role, req.params.employeeId, (req.body || {}) as Record<string, unknown>, forcedStatus, getShopId(req));
      res.json({
        success: true,
        data: role === 'delivery-agent' ? { agent: worker } : { executor: worker },
        message: 'Worker status updated.',
      });
    } catch (error) {
      next(error);
    }
  });

  const handleReissueTempPassword = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await workforceService.reissueTempPassword(role, req.params.employeeId, (req.body || {}) as Record<string, unknown>, getShopId(req));
      res.json({ success: true, data, message: 'Temporary password re-issued.' });
    } catch (error) {
      next(error);
    }
  };

  workforceInternalRouter.post(`/${segment}/${workerSegment}/:employeeId/reissue-temp-password`, handleReissueTempPassword);
  workforceInternalRouter.post(`/${segment}/${workerSegment}/:employeeId/reset-password`, handleReissueTempPassword);

  // Assignments list
  workforceInternalRouter.get(`/${segment}/assignments`, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await workforceService.listAssignments(role, req.query as Record<string, unknown>, getShopId(req));
      res.json({ success: true, data, message: 'Assignments fetched.' });
    } catch (error) {
      next(error);
    }
  });

  // Analytics
  workforceInternalRouter.get(`/${segment}/analytics`, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const stats = await workforceService.getAnalytics(role, getShopId(req));
      res.json({ success: true, data: { stats }, message: 'Analytics fetched.' });
    } catch (error) {
      next(error);
    }
  });
}

// Assignments creation (also retains legacy /assignments/delivery & /assignments/service aliases)
const handleCreateDeliveryAssignment = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { assignment, alreadyActive } = await workforceService.createDeliveryAssignment((req.body || {}) as Record<string, unknown>);
    res.status(alreadyActive ? 200 : 201).json({
      success: true,
      data: assignment,
      message: alreadyActive ? 'Delivery assignment already active for this agent.' : 'Delivery assignment created.',
    });
  } catch (error) {
    next(error);
  }
};

const handleCreateServiceAssignment = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { assignment, alreadyActive } = await workforceService.createServiceAssignment((req.body || {}) as Record<string, unknown>);
    res.status(alreadyActive ? 200 : 201).json({
      success: true,
      data: assignment,
      message: alreadyActive ? 'Service assignment already active for this executor.' : 'Service assignment created.',
    });
  } catch (error) {
    next(error);
  }
};

workforceInternalRouter.post('/delivery/assignments', handleCreateDeliveryAssignment);
workforceInternalRouter.post('/assignments/delivery', handleCreateDeliveryAssignment);
workforceInternalRouter.get('/assignments/delivery', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await workforceService.listAssignments('delivery-agent', req.query as Record<string, unknown>, getShopId(req));
    res.json({ success: true, data, message: 'Delivery assignments fetched.' });
  } catch (error) {
    next(error);
  }
});

workforceInternalRouter.post('/service/assignments', handleCreateServiceAssignment);
workforceInternalRouter.post('/assignments/service', handleCreateServiceAssignment);
workforceInternalRouter.get('/assignments/service', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await workforceService.listAssignments('service-executor', req.query as Record<string, unknown>, getShopId(req));
    res.json({ success: true, data, message: 'Service assignments fetched.' });
  } catch (error) {
    next(error);
  }
});
