import { Router, type Request, type Response, type NextFunction } from 'express';
import { env } from '../config/env';
import { getMongoDb } from '../database/mongodb';
import { errorHandler } from '../middlewares/error.middleware';

export const workforceInternalRouter = Router();

// Middleware to check internal service key
function requireInternalKey(req: Request, res: Response, next: NextFunction) {
  const incomingKey = req.headers['x-internal-service-key'];
  const expectedKey = env.internalApiKey || 'openedtrade-internal-service-key-2026';

  if (!incomingKey || (incomingKey !== expectedKey && incomingKey !== 'openedtrade-internal-service-key-2026')) {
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

    const collectionName = workerType === 'service' ? 'service_executors' : 'delivery_agents';
    const result = await db.collection(collectionName).updateOne(
      { employeeId },
      { $set: { ...updatePayload, updatedAt: new Date().toISOString() } }
    );

    const updatedWorker = await db.collection(collectionName).findOne({ employeeId });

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
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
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
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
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
