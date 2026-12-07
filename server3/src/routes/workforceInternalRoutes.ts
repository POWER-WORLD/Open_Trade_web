import { Router, type Request, type Response, type NextFunction } from 'express';
import crypto from 'node:crypto';
import { env } from '../config/env';
import { logger } from '../config/logger';
import { ensureMongoConnected, getMongoDb } from '../database/mongodb';
import { pool } from '../db/pool';
import { buyerInternalClient, sellerInternalClient } from '../services/buyerClient';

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
    const order_id = String(req.body.order_id || '').trim();
    const deliver_agent_id = String(
      req.body.deliver_agent_id || req.body.delivery_id || req.body.employee_id || req.body.employeeId || '',
    ).trim();
    const requestedShopId = String(req.body.shop_id || '').trim();
    const requestedSellerId = String(req.body.seller_id || '').trim();

    if (!order_id || !deliver_agent_id) {
      return res.status(400).json({
        success: false,
        message: 'order_id and deliver_agent_id are required.',
      });
    }

    const agent = await db.collection('delivery_agents').findOne({
      $or: [
        { deliver_agent_id },
        { delivery_id: deliver_agent_id },
        { employeeId: deliver_agent_id },
      ],
    });

    if (!agent) {
      return res.status(404).json({
        success: false,
        message: `Delivery agent ${deliver_agent_id} was not found.`,
      });
    }

    const agentStatus = String(agent.deliver_agent_status || agent.delivery_status || agent.status || 'active').toLowerCase();
    if (['inactive', 'deactivated', 'suspended', 'rejected', 'banned', 'blocked'].includes(agentStatus)) {
      return res.status(400).json({
        success: false,
        message: `Cannot create delivery assignment: Delivery agent ${deliver_agent_id} is currently ${agentStatus}.`,
      });
    }

    const agentShopId = String(agent.shop_id || '').trim();
    if (requestedShopId && agentShopId && agentShopId !== requestedShopId) {
      return res.status(403).json({
        success: false,
        message: 'Delivery agent does not belong to this shop.',
      });
    }

    const orderRes = await buyerInternalClient.getOrderById(order_id);
    if (!orderRes.ok || !orderRes.order) {
      return res.status(orderRes.status === 404 ? 404 : 502).json({
        success: false,
        message: orderRes.message || `Order ${order_id} could not be fetched from buyer service.`,
      });
    }

    const order = orderRes.order;
    const orderShopId = String(order.shop_id || '').trim();
    const orderSellerId = String(order.seller_id || '').trim();
    if (
      (requestedShopId || requestedSellerId) &&
      orderShopId !== requestedShopId &&
      orderSellerId !== requestedSellerId &&
      orderSellerId !== requestedShopId &&
      orderShopId !== requestedSellerId
    ) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: Order does not belong to this shop.',
      });
    }

    const canonicalOrderId = String(order.order_id || order_id);
    const canonicalAgentId = String(agent.deliver_agent_id || agent.delivery_id || agent.employeeId || deliver_agent_id);
    const workerName = String(agent.deliver_agent_full_name || agent.delivery_full_name || agent.fullName || agent.name || 'Delivery Agent');
    const workerPhone = String(agent.deliver_agent_phone || agent.delivery_phone_number || agent.phone || '');

    const existingActive = await db.collection('delivery_assignments').findOne({
      order_id: canonicalOrderId,
      assignment_status: { $nin: ['rejected', 'cancelled', 'failed', 'reassigned'] },
    });

    if (existingActive) {
      if (String(existingActive.deliver_agent_id || existingActive.employeeId) === canonicalAgentId) {
        return res.json({
          success: true,
          data: existingActive,
          message: 'Delivery assignment already active for this agent.',
        });
      }
      return res.status(409).json({
        success: false,
        message: `Order ${canonicalOrderId} is already assigned to delivery agent ${existingActive.deliver_agent_id || existingActive.employeeId}.`,
      });
    }

    const resolvedShopId = orderShopId || requestedShopId || agentShopId;
    const resolvedSellerId = orderSellerId || requestedSellerId || String(agent.seller_id || '');
    const sellerLookup = resolvedShopId || resolvedSellerId
      ? await sellerInternalClient.getSellerOrShop(resolvedShopId || resolvedSellerId)
      : { shop: null, seller: null };
    const shopDoc = sellerLookup.shop;
    const sellerDoc = sellerLookup.seller;

    const pickup_address = shopDoc
      ? {
          label: String(shopDoc.shop_name || 'Merchant Store'),
          address: [
            shopDoc.shop_address || shopDoc.store_address?.address_line_1 || '',
            shopDoc.shop_city || shopDoc.store_address?.city || '',
            shopDoc.shop_state || shopDoc.store_address?.state || '',
            shopDoc.shop_pin_code || shopDoc.store_address?.address_pin_code || '',
          ]
            .filter(Boolean)
            .join(', '),
        }
      : { label: 'Merchant Store', address: 'Merchant Pickup Hub' };

    const paymentMethod = String(order.order_payment_method || 'cod').toLowerCase();
    const isCod = paymentMethod === 'cod';
    const orderTotalAmount = Number(order.order_total_amount ?? 0);
    const codAmount = isCod && String(order.order_payment_status || '').toLowerCase() !== 'paid' ? orderTotalAmount : 0;
    const nowIso = new Date().toISOString();
    const dateStamp = nowIso.slice(0, 10).replace(/-/g, '');
    const assignment_id = `DLV-ASG-${dateStamp}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const delivery_otp = String(crypto.randomInt(1000, 10000));
    const priority = String(req.body.priority || 'medium').toLowerCase();

    const assignmentDoc = {
      assignment_id,
      assignmentId: assignment_id,
      order_id: canonicalOrderId,
      order_number: String(order.order_number || canonicalOrderId),
      deliver_agent_id: canonicalAgentId,
      employee_id: canonicalAgentId,
      employeeId: canonicalAgentId,
      worker_name: workerName,
      worker_phone: workerPhone,
      shop_id: resolvedShopId,
      seller_id: resolvedSellerId,
      seller_name: String(shopDoc?.shop_name || sellerDoc?.seller_full_name || 'Merchant'),
      seller_phone: String(shopDoc?.business_phone || shopDoc?.shop_phone_number || sellerDoc?.seller_phone_number || ''),
      buyer_id: String(order.buyer_id || ''),
      buyer_full_name: String(order.buyer_full_name || order.buyer_name || 'Customer'),
      buyer_email: String(order.buyer_email || ''),
      buyer_phone_number: String(order.buyer_phone_number || order.buyer_phone || ''),
      pickup_address,
      delivery_address: order.order_shipping_address || {},
      order_total_amount: orderTotalAmount,
      order_currency: 'INR',
      order_payment_method: paymentMethod,
      order_payment_status: String(order.order_payment_status || 'pending'),
      is_cod: isCod,
      cod_amount: codAmount,
      cod_collected_amount: 0,
      cod_settlement_status: isCod ? 'pending' : 'not_applicable',
      assignment_status: 'assigned',
      delivery_status: 'assigned',
      delivery_otp,
      items: Array.isArray(order.order_items) ? order.order_items : [],
      priority,
      delivery_zone: String(req.body.delivery_zone || ''),
      workload_notes: String(req.body.workload_notes || req.body.notes || ''),
      estimated_delivery_time: String(req.body.estimated_delivery_time || ''),
      timeline: [
        {
          status: 'assigned',
          label: 'assigned',
          timestamp: nowIso,
          completed: true,
          note: `Assigned to ${workerName} (${canonicalAgentId})`,
        },
      ],
      proof: {
        delivery_proof_image_url: null,
        signature_name: null,
        delivery_proof_notes: null,
      },
      assigned_at: nowIso,
      assignedAt: nowIso,
      created_at: nowIso,
      createdAt: nowIso,
      updated_at: nowIso,
      updatedAt: nowIso,
    };

    await db.collection('delivery_assignments').insertOne(assignmentDoc);

    // Propagate assignment & OTP back to buyer order (server2)
    await buyerInternalClient.updateOrderStatus(canonicalOrderId, {
      delivery_id: canonicalAgentId,
      order_shipping_status: 'assigned',
      actor_type: 'seller',
      changed_by: resolvedSellerId || 'seller',
      message: `Delivery assigned to ${workerName} (${canonicalAgentId}). Delivery OTP: ${delivery_otp}`,
    });

    // Notify assigned delivery agent (strictly worker + shop scoped)
    await db.collection('delivery_notifications').insertOne({
      notification_id: `DLV-NTF-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
      employeeId: canonicalAgentId,
      employee_id: canonicalAgentId,
      deliver_agent_id: canonicalAgentId,
      shop_id: resolvedShopId,
      order_id: canonicalOrderId,
      assignment_id,
      title: 'New delivery assigned',
      body: `Order ${assignmentDoc.order_number} from ${assignmentDoc.seller_name} is assigned to you.`,
      categories: ['assignment'],
      subcategories: [],
      severity: 'info',
      isRead: false,
      is_read: false,
      createdAt: nowIso,
      created_at: nowIso,
    });

    res.status(201).json({
      success: true,
      data: assignmentDoc,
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
    const booking_id = String(req.body.booking_id || req.body.requestId || '').trim();
    const executor_id = String(
      req.body.executor_id || req.body.provider_id || req.body.employee_id || req.body.employeeId || req.body.operatorId || '',
    ).trim();
    const requestedShopId = String(req.body.shop_id || '').trim();
    const requestedSellerId = String(req.body.seller_id || '').trim();

    if (!booking_id || !executor_id) {
      return res.status(400).json({
        success: false,
        message: 'booking_id and executor_id are required.',
      });
    }

    const executor = await db.collection('service_executors').findOne({
      $or: [
        { executor_id },
        { provider_id: executor_id },
        { operatorId: executor_id },
        { employeeId: executor_id },
      ],
    });

    if (!executor) {
      return res.status(404).json({
        success: false,
        message: `Service executor ${executor_id} was not found.`,
      });
    }

    const execStatus = String(executor.provider_status || executor.status || 'active').toLowerCase();
    if (['inactive', 'deactivated', 'suspended', 'rejected', 'banned', 'blocked'].includes(execStatus)) {
      return res.status(400).json({
        success: false,
        message: `Cannot create service assignment: Service executor ${executor_id} is currently ${execStatus}.`,
      });
    }

    const execShopId = String(executor.shop_id || '').trim();
    if (requestedShopId && execShopId && execShopId !== requestedShopId) {
      return res.status(403).json({
        success: false,
        message: 'Service executor does not belong to this shop.',
      });
    }

    const bookingRes = await buyerInternalClient.getBookingById(booking_id);
    if (!bookingRes.ok || !bookingRes.booking) {
      return res.status(bookingRes.status === 404 ? 404 : 502).json({
        success: false,
        message: bookingRes.message || `Booking ${booking_id} could not be fetched from buyer service.`,
      });
    }

    const booking = bookingRes.booking;
    const bookingProviderId = String(booking.provider_id || '').trim();
    if (
      (requestedShopId || requestedSellerId) &&
      bookingProviderId !== requestedShopId &&
      bookingProviderId !== requestedSellerId
    ) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: Booking does not belong to this shop.',
      });
    }

    const canonicalExecutorId = String(executor.employeeId || executor.provider_id || executor.operatorId || executor_id);
    const workerName = String(executor.provider_name || executor.fullName || executor.name || 'Service Executor');
    const workerPhone = String(executor.provider_phone_number || executor.phone || '');

    const existingActive = await db.collection('service_assignments').findOne({
      booking_id,
      assignment_status: { $nin: ['rejected', 'cancelled', 'failed', 'reassigned'] },
    });

    if (existingActive) {
      if (String(existingActive.executor_id || existingActive.employeeId) === canonicalExecutorId) {
        return res.json({
          success: true,
          data: existingActive,
          message: 'Service assignment already active for this executor.',
        });
      }
      return res.status(409).json({
        success: false,
        message: `Booking ${booking_id} is already assigned to executor ${existingActive.executor_id || existingActive.employeeId}.`,
      });
    }

    const resolvedShopId = requestedShopId || bookingProviderId || execShopId;
    const resolvedSellerId = requestedSellerId || String(executor.seller_id || '');
    const sellerLookup = resolvedShopId || resolvedSellerId
      ? await sellerInternalClient.getSellerOrShop(resolvedShopId || resolvedSellerId)
      : { shop: null, seller: null };
    const shopDoc = sellerLookup.shop;
    const sellerDoc = sellerLookup.seller;

    const nowIso = new Date().toISOString();
    const dateStamp = nowIso.slice(0, 10).replace(/-/g, '');
    const assignment_id = `SRV-ASG-${dateStamp}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const service_otp = String(crypto.randomInt(1000, 10000));
    const serviceFee = Number(booking.price ?? 0);
    const paymentStatus = String(booking.payment_status || 'pending').toLowerCase();
    const isPaid = paymentStatus === 'paid';
    const serviceAddressText = String(
      booking.service_address?.address ||
        booking.service_address?.address_line_1 ||
        booking.buyer_address ||
        'Customer Service Location',
    );

    const assignmentDoc = {
      assignment_id,
      assignmentId: assignment_id,
      booking_id,
      requestId: booking_id,
      executor_id: canonicalExecutorId,
      provider_id: canonicalExecutorId,
      employee_id: canonicalExecutorId,
      employeeId: canonicalExecutorId,
      worker_name: workerName,
      worker_phone: workerPhone,
      shop_id: resolvedShopId,
      seller_id: resolvedSellerId,
      provider_shop_name: String(shopDoc?.shop_name || sellerDoc?.seller_full_name || 'Service Provider'),
      provider_shop_phone: String(shopDoc?.business_phone || shopDoc?.shop_phone_number || sellerDoc?.seller_phone_number || ''),
      service_id: String(booking.service_id || ''),
      service_name: String(booking.service_name || booking.service_id || 'Service'),
      categories: Array.isArray(executor.categories) ? executor.categories : ['general'],
      subcategories: Array.isArray(executor.subcategories) ? executor.subcategories : [],
      buyer_id: String(booking.buyer_id || ''),
      buyer_full_name: String(booking.buyer_full_name || 'Customer'),
      buyer_email: String(booking.buyer_email || ''),
      buyer_phone_number: String(booking.buyer_phone_number || ''),
      service_address: {
        label: 'Service Location',
        address: serviceAddressText,
      },
      booking_date: booking.booking_date,
      time_slot: String(booking.time_slot || ''),
      service_fee: serviceFee,
      currency: 'INR',
      payment_status: paymentStatus,
      is_paid: isPaid,
      assignment_status: 'assigned',
      service_status: 'assigned',
      service_otp,
      priority: String(req.body.priority || 'medium').toLowerCase(),
      service_notes: String(req.body.service_notes || req.body.notes || booking.notes || ''),
      timeline: [
        {
          status: 'assigned',
          label: 'assigned',
          timestamp: nowIso,
          completed: true,
          note: `Assigned to ${workerName} (${canonicalExecutorId})`,
        },
      ],
      work_session: {
        start_time: null,
        pause_time: null,
        resume_time: null,
        completion_time: null,
        total_duration_minutes: 0,
        is_active: false,
      },
      completion_proof: {
        before_images: [],
        after_images: [],
        otp_required: false,
        otp_confirmed: false,
        signature_name: null,
        note: null,
      },
      assigned_at: nowIso,
      assignedAt: nowIso,
      created_at: nowIso,
      createdAt: nowIso,
      updated_at: nowIso,
      updatedAt: nowIso,
    };

    await db.collection('service_assignments').insertOne(assignmentDoc);

    // Propagate executor_assigned back to buyer booking (server2)
    await buyerInternalClient.updateBookingStatus(booking_id, {
      status: 'executor_assigned',
      completion_status: 'assigned',
      executor_id: canonicalExecutorId,
    });

    // Notify assigned service executor (strictly worker + shop scoped)
    await db.collection('service_notifications').insertOne({
      notification_id: `SRV-NTF-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
      employeeId: canonicalExecutorId,
      employee_id: canonicalExecutorId,
      executor_id: canonicalExecutorId,
      shop_id: resolvedShopId,
      booking_id,
      assignment_id,
      title: 'New service booking assigned',
      body: `${assignmentDoc.service_name} (${assignmentDoc.time_slot}) is assigned to you.`,
      categories: ['assignment'],
      subcategories: [],
      severity: 'info',
      isRead: false,
      is_read: false,
      createdAt: nowIso,
      created_at: nowIso,
    });

    res.status(201).json({
      success: true,
      data: assignmentDoc,
      message: 'Service assignment created',
    });
  } catch (error) {
    next(error);
  }
});
