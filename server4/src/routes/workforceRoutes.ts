import { Router } from 'express';
import mongoose from 'mongoose';

import prisma from '../database/prisma';
import { adminAuth } from '../middleware/auth';
import { hashPassword } from '../utils/password';

const router = Router();

const DELIVERY_APPLICATIONS = 'delivery_agent_applications';
const SERVICE_APPLICATIONS = 'service_executor_applications';
const DELIVERY_WORKERS = 'delivery_agents';
const SERVICE_WORKERS = 'service_executors';
const DELIVERY_ASSIGNMENTS = 'delivery_assignments';
const SERVICE_ASSIGNMENTS = 'service_assignments';
const DELIVERY_ACTIVITY = 'delivery_activity_logs';
const SERVICE_ACTIVITY = 'service_activity_logs';
const DELIVERY_NOTIFICATIONS = 'delivery_notifications';
const SERVICE_NOTIFICATIONS = 'service_notifications';
const DELIVERY_STATUS_LOGS = 'delivery_status_logs';
const SERVICE_STATUS_LOGS = 'service_status_logs';
const DELIVERY_LOCATIONS = 'delivery_locations';
const SERVICE_LOCATIONS = 'service_locations';

function getDb() {
  const db = mongoose.connection.db;
  if (!db) {
    throw new Error('MongoDB connection is not available.');
  }
  return db;
}

function clean(value: unknown) {
  return String(value ?? '').trim();
}

function toSuccess(message: string, data: unknown) {
  return { success: true, message, data, error: null };
}

function todayStamp() {
  return new Date().toISOString().slice(0, 10).replace(/-/g, '');
}

function nextId(prefix: string, count: number) {
  return `${prefix}-${todayStamp()}-${String(count + 1).padStart(4, '0')}`;
}

function normalizeList(value: unknown) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof value === 'string') {
    return value.split(',').map((item) => item.trim()).filter(Boolean);
  }
  return [];
}

function normalizeObject(value: unknown) {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }

  return {};
}

function publicApplication(document: any) {
  const draft = normalizeObject(document.draft);

  return {
    applicationId: String(document.applicationId || document.applicationNumber || document._id),
    role: document.role,
    fullName: clean(document.fullName),
    phone: clean(document.phone),
    email: clean(document.email),
    address: clean(document.address),
    city: clean(document.city),
    state: clean(document.state),
    country: clean(document.country),
    pincode: clean(document.pincode),
    status: String(document.status || 'pending'),
    employeeId: document.employeeId ?? null,
    activatedAt: document.activatedAt ?? null,
    rejectionReason: document.rejectionReason ?? null,
    reviewNotes: document.reviewNotes ?? null,
    serviceCategories: normalizeList(document.serviceCategories ?? draft.serviceCategories),
    experienceYears: Number(document.experienceYears ?? draft.experienceYears ?? 0),
    certifications: Array.isArray(document.certifications) ? document.certifications : Array.isArray(draft.certifications) ? draft.certifications : [],
    documents: Array.isArray(document.documents) ? document.documents : Array.isArray(draft.documents) ? draft.documents : [],
    portfolio: Array.isArray(document.portfolio) ? document.portfolio : Array.isArray(draft.portfolio) ? draft.portfolio : [],
    emergencyContact: document.emergencyContact ?? draft.emergencyContact ?? null,
    preferredZones: normalizeList(document.preferredZones ?? draft.preferredZones),
    uploads: Array.isArray(document.uploads) ? document.uploads : [],
    submittedAt: String(document.submittedAt || document.createdAt || new Date().toISOString()),
    updatedAt: String(document.updatedAt || document.submittedAt || new Date().toISOString()),
    draft: document.draft || document,
  };
}

function deliveryWorker(document: any, profile: any = {}) {
  return {
    _id: String(document._id || profile._id || document.employeeId || profile.employeeId),
    employeeId: String(profile.employeeId || document.employeeId || document.agentId || ''),
    fullName: String(profile.fullName || document.fullName || document.name || ''),
    email: String(profile.email || document.email || ''),
    phone: String(profile.phone || document.phone || ''),
    city: String(profile.city || document.city || ''),
    state: String(profile.state || document.state || ''),
    vehicleType: String(profile.vehicleType || document.vehicleType || ''),
    assignedRegions: normalizeList(profile.assignedRegions),
    status: String(profile.status || document.status || 'active'),
    completedDeliveries: Number(profile.completedDeliveries ?? 0),
    failedDeliveries: Number(profile.failedDeliveries ?? 0),
    customerRating: Number(profile.customerRating ?? 0),
    deliveryCompletionRate: Number(profile.deliveryCompletionRate ?? 0),
    totalCODCollected: Number(profile.totalCODCollected ?? 0),
    totalEarnings: Number(profile.totalEarnings ?? 0),
    accountActivatedAt: profile.accountActivatedAt ?? document.accountActivatedAt ?? null,
    lastLoginAt: profile.lastLoginAt ?? null,
    online: Boolean(profile.online),
  };
}

function serviceWorker(document: any, profile: any = {}) {
  return {
    _id: String(document._id || profile._id || document.employeeId || profile.employeeId),
    employeeId: String(profile.employeeId || document.employeeId || document.operatorId || ''),
    fullName: String(profile.fullName || document.fullName || document.name || ''),
    email: String(profile.email || document.email || ''),
    phone: String(profile.phone || document.phone || ''),
    city: String(profile.city || document.city || ''),
    state: String(profile.state || document.state || ''),
    serviceCategories: normalizeList(profile.serviceCategories),
    assignedRegions: normalizeList(profile.assignedRegions),
    status: String(profile.status || document.status || 'active'),
    completedServices: Number(profile.completedServices ?? 0),
    earnings: Number(profile.earnings ?? 0),
    rating: Number(profile.rating ?? 0),
    accountActivatedAt: profile.accountActivatedAt ?? document.accountActivatedAt ?? null,
    lastLoginAt: profile.lastLoginAt ?? null,
    online: Boolean(profile.online),
  };
}

async function writeActivity(collectionName: string, payload: Record<string, unknown>) {
  await getDb().collection(collectionName).insertOne({
    ...payload,
    createdAt: new Date().toISOString(),
  });
}

async function writeNotification(collectionName: string, payload: Record<string, unknown>) {
  await getDb().collection(collectionName).insertOne({
    ...payload,
    isRead: false,
    createdAt: new Date().toISOString(),
  });
}

async function upsertWorkerProfile(collectionName: string, employeeId: string, payload: Record<string, unknown>) {
  await getDb().collection(collectionName).updateOne({ employeeId }, { $set: payload, $setOnInsert: { createdAt: new Date().toISOString() } }, { upsert: true });
}

async function createApplication(collectionName: string, role: 'delivery-agent' | 'service-executor', body: Record<string, unknown>) {
  const collection = getDb().collection(collectionName);
  const applicationId = String(body.applicationId || body.applicationNumber || `${role === 'delivery-agent' ? 'DLV' : 'EXE'}-APP-${Date.now()}`);
  const now = new Date().toISOString();
  const document = {
    applicationId,
    role,
    fullName: clean(body.fullName),
    phone: clean(body.phone),
    email: clean(body.email),
    address: clean(body.address),
    city: clean(body.city),
    state: clean(body.state),
    country: clean(body.country),
    pincode: clean(body.pincode),
    status: 'pending',
    submittedAt: now,
    updatedAt: now,
    uploads: Array.isArray(body.uploads) ? body.uploads : [],
    draft: body,
  };

  await collection.updateOne({ applicationId }, { $set: document }, { upsert: true });
  return document;
}

async function approveApplication(collectionName: string, workerCollectionName: string, prismaModel: 'deliveryAgent' | 'serviceOperator', rolePrefix: string, profilePayload: Record<string, unknown>, body: Record<string, unknown>) {
  const application = await getDb().collection(collectionName).findOne({ applicationId: String(profilePayload.applicationId || profilePayload.applicationNumber || '') });
  if (!application) {
    throw new Error('Application not found.');
  }

  const workerCount = await (prisma as any)[prismaModel].count();
  const employeeId = nextId(rolePrefix, workerCount);
  const tempPassword = String(body.password || body.tempPassword || 'OpenTrade@123');
  const hashedPassword = hashPassword(tempPassword);

  if (prismaModel === 'deliveryAgent') {
    await (prisma as any).deliveryAgent.create({
      data: {
        agentId: employeeId,
        name: application.fullName,
        email: application.email,
        phone: application.phone,
        passwordHash: hashedPassword,
        status: 'active',
      },
    });
  } else {
    await (prisma as any).serviceOperator.create({
      data: {
        operatorId: employeeId,
        name: application.fullName,
        email: application.email,
        phone: application.phone,
        passwordHash: hashedPassword,
        status: 'active',
      },
    });
  }

  const now = new Date().toISOString();
  const regions = normalizeList(body.assignedRegions || body.assignedZones);
  const categories = normalizeList(body.assignedCategories || body.serviceCategories);

  await upsertWorkerProfile(workerCollectionName, employeeId, {
    employeeId,
    fullName: application.fullName,
    email: application.email,
    phone: application.phone,
    city: application.city,
    state: application.state,
    status: 'active',
    // store the hashed password in Mongo so other services (auth) can verify
    passwordHash: hashedPassword,
    accountActivatedAt: now,
    lastLoginAt: null,
    online: false,
    assignedRegions: regions,
    vehicleType: application.draft?.vehicleType ?? null,
    serviceCategories: categories,
    completedDeliveries: 0,
    failedDeliveries: 0,
    customerRating: 0,
    deliveryCompletionRate: 0,
    totalCODCollected: 0,
    totalEarnings: 0,
    completedServices: 0,
    earnings: 0,
    rating: 0,
    updatedAt: now,
  });

  await getDb().collection(collectionName).updateOne({ applicationId: application.applicationId }, {
    $set: {
      status: 'approved',
      employeeId,
      activatedAt: now,
      temporaryPassword: tempPassword,
      reviewNotes: String(body.reviewNotes || body.notes || ''),
      updatedAt: now,
    },
  });

  await writeActivity(rolePrefix === 'DLV' ? DELIVERY_ACTIVITY : SERVICE_ACTIVITY, {
    applicationId: application.applicationId,
    employeeId,
    action: 'application_approved',
    adminId: String(body.adminId || 'admin'),
    details: { assignedRegions: regions, serviceCategories: categories },
  });

  await writeNotification(rolePrefix === 'DLV' ? DELIVERY_NOTIFICATIONS : SERVICE_NOTIFICATIONS, {
    employeeId,
    title: 'Account approved',
    body: `Your workforce account has been activated. Employee ID: ${employeeId}`,
    category: 'approval',
    severity: 'info',
    meta: { applicationId: application.applicationId },
  });

  return { applicationId: application.applicationId, employeeId, status: 'approved', temporaryPassword: tempPassword };
}

async function rejectApplication(collectionName: string, body: Record<string, unknown>) {
  const applicationId = String(body.applicationId || body.applicationNumber || body.id || '');
  const collection = getDb().collection(collectionName);
  const application = await collection.findOne({ applicationId });
  if (!application) {
    throw new Error('Application not found.');
  }

  const reason = clean(body.reason || body.rejectionReason || body.reviewNotes);
  await collection.updateOne({ applicationId }, { $set: { status: 'rejected', rejectionReason: reason, updatedAt: new Date().toISOString() } });
  return { applicationId, status: 'rejected', reason };
}

function response404(res: any, message: string) {
  return res.status(404).json({ success: false, message, data: null, error: null });
}

router.use(adminAuth);

router.post('/applications/delivery-agent', async (req, res) => {
  try {
    const document = await createApplication(DELIVERY_APPLICATIONS, 'delivery-agent', req.body);
    res.json(toSuccess('Delivery application submitted.', { applicationId: document.applicationId, status: 'pending', role: 'delivery-agent', reviewEta: '24-48 business hours', submittedAt: document.submittedAt }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to submit delivery application.', data: null, error: String(error) });
  }
});

router.post('/applications/service-executor', async (req, res) => {
  try {
    const document = await createApplication(SERVICE_APPLICATIONS, 'service-executor', req.body);
    res.json(toSuccess('Service application submitted.', { applicationId: document.applicationId, status: 'pending', role: 'service-executor', reviewEta: '24-48 business hours', submittedAt: document.submittedAt }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to submit service application.', data: null, error: String(error) });
  }
});

router.get('/applications/status', async (req, res) => {
  try {
    const identifier = clean(req.query.applicationId || req.query.applicationNumber || req.query.identifier);
    if (!identifier) {
      return res.status(400).json({ success: false, message: 'applicationId or identifier is required.', data: null, error: null });
    }

    const delivery = await getDb().collection(DELIVERY_APPLICATIONS).findOne({ $or: [{ applicationId: identifier }, { email: identifier }, { phone: identifier }] });
    const service = await getDb().collection(SERVICE_APPLICATIONS).findOne({ $or: [{ applicationId: identifier }, { email: identifier }, { phone: identifier }] });
    const application = delivery || service;

    if (!application) {
      return response404(res, 'Application not found.');
    }

    res.json(toSuccess('Application status fetched.', { application: publicApplication(application) }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch application status.', data: null, error: String(error) });
  }
});

router.get('/delivery/applications/pending', async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.max(1, Number(req.query.limit || 20));
    const city = clean(req.query.city);
    const vehicleType = clean(req.query.vehicleType);
    const filter: Record<string, unknown> = { status: { $in: ['pending', 'under_review'] } };

    if (city) filter.city = new RegExp(city, 'i');
    if (vehicleType) filter['draft.vehicleType'] = new RegExp(vehicleType, 'i');

    const collection = getDb().collection(DELIVERY_APPLICATIONS);
    const total = await collection.countDocuments(filter);
    const applications = await collection.find(filter).sort({ submittedAt: -1 }).skip((page - 1) * limit).limit(limit).toArray();
    res.json(toSuccess('Pending delivery applications fetched.', { applications: applications.map(publicApplication), total, page, pages: Math.max(1, Math.ceil(total / limit)) }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch pending applications.', data: null, error: String(error) });
  }
});

router.get('/delivery/applications/:applicationId', async (req, res) => {
  try {
    const application = await getDb().collection(DELIVERY_APPLICATIONS).findOne({ applicationId: req.params.applicationId });
    if (!application) {
      return response404(res, 'Application not found.');
    }
    res.json(toSuccess('Delivery application fetched.', { application: publicApplication(application) }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch delivery application.', data: null, error: String(error) });
  }
});

router.patch('/delivery/applications/:applicationId/approve', async (req, res) => {
  try {
    const result = await approveApplication(DELIVERY_APPLICATIONS, DELIVERY_WORKERS, 'deliveryAgent', 'DLV', { ...req.body, applicationId: req.params.applicationId }, req.body);
    res.json(toSuccess('Delivery application approved.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to approve delivery application.', data: null, error: String(error) });
  }
});

router.patch('/delivery/applications/:applicationId/reject', async (req, res) => {
  try {
    const result = await rejectApplication(DELIVERY_APPLICATIONS, { ...req.body, applicationId: req.params.applicationId });
    await writeActivity(DELIVERY_ACTIVITY, {
      applicationId: req.params.applicationId,
      action: 'application_rejected',
      adminId: String(req.body.adminId || 'admin'),
      details: { reason: result.reason },
    });
    res.json(toSuccess('Delivery application rejected.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to reject delivery application.', data: null, error: String(error) });
  }
});

router.get('/service-applications', async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.max(1, Number(req.query.limit || 20));
    const q = clean(req.query.q);
    const filter: Record<string, unknown> = { status: { $in: ['pending', 'under_review'] } };

    if (q) {
      filter.$or = [
        { fullName: new RegExp(q, 'i') },
        { email: new RegExp(q, 'i') },
        { phone: new RegExp(q, 'i') },
        { applicationId: new RegExp(q, 'i') },
      ];
    }

    const collection = getDb().collection(SERVICE_APPLICATIONS);
    const total = await collection.countDocuments(filter);
    const applications = await collection.find(filter).sort({ submittedAt: -1 }).skip((page - 1) * limit).limit(limit).toArray();
    res.json(toSuccess('Service applications fetched.', { applications: applications.map(publicApplication), total, page, pages: Math.max(1, Math.ceil(total / limit)) }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch service applications.', data: null, error: String(error) });
  }
});

router.get('/service-applications/:applicationId', async (req, res) => {
  try {
    const application = await getDb().collection(SERVICE_APPLICATIONS).findOne({ applicationId: req.params.applicationId });
    if (!application) {
      return response404(res, 'Application not found.');
    }
    res.json(toSuccess('Service application fetched.', { application: publicApplication(application) }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch service application.', data: null, error: String(error) });
  }
});

router.patch('/service-applications/:applicationId/approve', async (req, res) => {
  try {
    const result = await approveApplication(SERVICE_APPLICATIONS, SERVICE_WORKERS, 'serviceOperator', 'EXE', { ...req.body, applicationId: req.params.applicationId }, req.body);
    res.json(toSuccess('Service application approved.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to approve service application.', data: null, error: String(error) });
  }
});

router.patch('/service-applications/:applicationId/reject', async (req, res) => {
  try {
    const result = await rejectApplication(SERVICE_APPLICATIONS, { ...req.body, applicationId: req.params.applicationId });
    await writeActivity(SERVICE_ACTIVITY, {
      applicationId: req.params.applicationId,
      action: 'application_rejected',
      adminId: String(req.body.adminId || 'admin'),
      details: { reason: result.reason },
    });
    res.json(toSuccess('Service application rejected.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to reject service application.', data: null, error: String(error) });
  }
});

router.get('/delivery/agents', async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.max(1, Number(req.query.limit || 20));
    const q = clean(req.query.q);
    const status = clean(req.query.status);
    const region = clean(req.query.region);
    const profiles = await getDb().collection(DELIVERY_WORKERS).find({}).toArray();
    const workers = profiles.map((profile) => deliveryWorker(profile, profile));
    const filtered = workers.filter((worker) => {
      if (status && worker.status !== status) return false;
      if (region && !worker.assignedRegions.some((value) => value.toLowerCase() === region.toLowerCase())) return false;
      if (q && !`${worker.employeeId} ${worker.fullName} ${worker.email} ${worker.phone} ${worker.city}`.toLowerCase().includes(q.toLowerCase())) return false;
      return true;
    });
    res.json(toSuccess('Delivery agents fetched.', { agents: filtered.slice((page - 1) * limit, (page - 1) * limit + limit), total: filtered.length, page, pages: Math.max(1, Math.ceil(filtered.length / limit)) }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch delivery agents.', data: null, error: String(error) });
  }
});

router.get('/delivery/agents/:employeeId', async (req, res) => {
  try {
    const profile = await getDb().collection(DELIVERY_WORKERS).findOne({ employeeId: req.params.employeeId });
    if (!profile) return response404(res, 'Delivery agent not found.');
    res.json(toSuccess('Delivery agent fetched.', { agent: deliveryWorker(profile, profile) }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch delivery agent.', data: null, error: String(error) });
  }
});

router.patch('/delivery/agents/:employeeId', async (req, res) => {
  try {
    const status = clean(req.body.status || req.body.newStatus || req.body.action);
    await getDb().collection(DELIVERY_WORKERS).updateOne({ employeeId: req.params.employeeId }, { $set: { status, updatedAt: new Date().toISOString() } });
    await writeActivity(DELIVERY_ACTIVITY, { employeeId: req.params.employeeId, action: 'worker_status_changed', adminId: String(req.body.adminId || 'admin'), details: { status } });
    res.json(toSuccess('Delivery agent updated.', { employeeId: req.params.employeeId, status }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update delivery agent.', data: null, error: String(error) });
  }
});

router.get('/service/executors', async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.max(1, Number(req.query.limit || 20));
    const q = clean(req.query.q);
    const status = clean(req.query.status);
    const category = clean(req.query.category);
    const profiles = await getDb().collection(SERVICE_WORKERS).find({}).toArray();
    const workers = profiles.map((profile) => serviceWorker(profile, profile));
    const filtered = workers.filter((worker) => {
      if (status && worker.status !== status) return false;
      if (category && !worker.serviceCategories.some((value) => value.toLowerCase() === category.toLowerCase())) return false;
      if (q && !`${worker.employeeId} ${worker.fullName} ${worker.email} ${worker.phone} ${worker.city}`.toLowerCase().includes(q.toLowerCase())) return false;
      return true;
    });
    res.json(toSuccess('Service executors fetched.', { executors: filtered.slice((page - 1) * limit, (page - 1) * limit + limit), total: filtered.length, page, pages: Math.max(1, Math.ceil(filtered.length / limit)) }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch service executors.', data: null, error: String(error) });
  }
});

router.get('/service/executors/:employeeId', async (req, res) => {
  try {
    const profile = await getDb().collection(SERVICE_WORKERS).findOne({ employeeId: req.params.employeeId });
    if (!profile) return response404(res, 'Service executor not found.');
    res.json(toSuccess('Service executor fetched.', { executor: serviceWorker(profile, profile) }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch service executor.', data: null, error: String(error) });
  }
});

router.patch('/service/executors/:employeeId', async (req, res) => {
  try {
    const status = clean(req.body.status || req.body.newStatus || req.body.action);
    await getDb().collection(SERVICE_WORKERS).updateOne({ employeeId: req.params.employeeId }, { $set: { status, updatedAt: new Date().toISOString() } });
    await writeActivity(SERVICE_ACTIVITY, { employeeId: req.params.employeeId, action: 'worker_status_changed', adminId: String(req.body.adminId || 'admin'), details: { status } });
    res.json(toSuccess('Service executor updated.', { employeeId: req.params.employeeId, status }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update service executor.', data: null, error: String(error) });
  }
});

router.post('/delivery/assignments', async (req, res) => {
  try {
    const assignmentId = nextId('DLV-ASG', await getDb().collection(DELIVERY_ASSIGNMENTS).countDocuments({}));
    const now = new Date().toISOString();
    const document = {
      assignmentId,
      orderId: clean(req.body.orderId),
      employeeId: clean(req.body.employeeId),
      customerName: clean(req.body.customerName),
      customerPhone: clean(req.body.customerPhone),
      pickupAddress: clean(req.body.pickupAddress),
      deliveryAddress: clean(req.body.deliveryAddress),
      status: 'assigned',
      isCOD: Boolean(req.body.isCOD),
      codAmount: req.body.codAmount ? Number(req.body.codAmount) : undefined,
      assignedAt: now,
      createdAt: now,
      updatedAt: now,
    };
    await getDb().collection(DELIVERY_ASSIGNMENTS).insertOne(document);
    await writeActivity(DELIVERY_ACTIVITY, { employeeId: document.employeeId, action: 'assignment_created', adminId: String(req.body.adminId || 'admin'), details: document });
    await writeNotification(DELIVERY_NOTIFICATIONS, { employeeId: document.employeeId, title: 'New assignment received', body: `Order ${document.orderId} is ready.`, category: 'assignment', severity: 'info', meta: document });
    res.json(toSuccess('Delivery assigned successfully.', document));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to create delivery assignment.', data: null, error: String(error) });
  }
});

router.post('/service/assignments', async (req, res) => {
  try {
    const assignmentId = nextId('SRV-ASG', await getDb().collection(SERVICE_ASSIGNMENTS).countDocuments({}));
    const now = new Date().toISOString();
    const document = {
      assignmentId,
      requestId: clean(req.body.requestId),
      employeeId: clean(req.body.employeeId),
      customerName: clean(req.body.customerName),
      customerPhone: clean(req.body.customerPhone),
      serviceLocation: clean(req.body.serviceLocation),
      serviceSummary: clean(req.body.serviceSummary),
      status: 'assigned',
      isPaid: Boolean(req.body.isPaid),
      serviceFee: req.body.serviceFee ? Number(req.body.serviceFee) : undefined,
      assignedAt: now,
      createdAt: now,
      updatedAt: now,
    };
    await getDb().collection(SERVICE_ASSIGNMENTS).insertOne(document);
    await writeActivity(SERVICE_ACTIVITY, { employeeId: document.employeeId, action: 'assignment_created', adminId: String(req.body.adminId || 'admin'), details: document });
    await writeNotification(SERVICE_NOTIFICATIONS, { employeeId: document.employeeId, title: 'New assignment received', body: `Service request ${document.requestId} is ready.`, category: 'assignment', severity: 'info', meta: document });
    res.json(toSuccess('Service assigned successfully.', document));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to create service assignment.', data: null, error: String(error) });
  }
});

router.get('/delivery/assignments', async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.max(1, Number(req.query.limit || 25));
    const employeeId = clean(req.query.employeeId);
    const status = clean(req.query.status);
    const filter: Record<string, unknown> = {};
    if (employeeId) filter.employeeId = employeeId;
    if (status) filter.status = status;
    const collection = getDb().collection(DELIVERY_ASSIGNMENTS);
    const total = await collection.countDocuments(filter);
    const assignments = await collection.find(filter).sort({ assignedAt: -1 }).skip((page - 1) * limit).limit(limit).toArray();
    res.json(toSuccess('Delivery assignments fetched.', { assignments, total, page, pages: Math.max(1, Math.ceil(total / limit)) }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load delivery assignments.', data: null, error: String(error) });
  }
});

router.get('/delivery/deliveries/active', async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.max(1, Number(req.query.limit || 25));
    const employeeId = clean(req.query.employeeId);
    const collection = getDb().collection(DELIVERY_ASSIGNMENTS);
    const filter: Record<string, unknown> = { status: { $in: ['assigned', 'accepted', 'picked_up', 'in_transit', 'delivered', 'failed'] } };
    if (employeeId) filter.employeeId = employeeId;
    const total = await collection.countDocuments(filter);
    const assignments = await collection.find(filter).sort({ assignedAt: -1 }).skip((page - 1) * limit).limit(limit).toArray();
    res.json(toSuccess('Active deliveries fetched.', { assignments, total, page, pages: Math.max(1, Math.ceil(total / limit)) }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load active deliveries.', data: null, error: String(error) });
  }
});

router.get('/service/assignments', async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.max(1, Number(req.query.limit || 25));
    const employeeId = clean(req.query.employeeId);
    const status = clean(req.query.status);
    const filter: Record<string, unknown> = {};
    if (employeeId) filter.employeeId = employeeId;
    if (status) filter.status = status;
    const collection = getDb().collection(SERVICE_ASSIGNMENTS);
    const total = await collection.countDocuments(filter);
    const assignments = await collection.find(filter).sort({ assignedAt: -1 }).skip((page - 1) * limit).limit(limit).toArray();
    res.json(toSuccess('Service assignments fetched.', { assignments, total, page, pages: Math.max(1, Math.ceil(total / limit)) }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load service assignments.', data: null, error: String(error) });
  }
});

router.get('/service/assignments/active', async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.max(1, Number(req.query.limit || 25));
    const employeeId = clean(req.query.employeeId);
    const collection = getDb().collection(SERVICE_ASSIGNMENTS);
    const filter: Record<string, unknown> = { status: { $in: ['assigned', 'accepted', 'in_progress', 'paused', 'completed', 'failed'] } };
    if (employeeId) filter.employeeId = employeeId;
    const total = await collection.countDocuments(filter);
    const assignments = await collection.find(filter).sort({ assignedAt: -1 }).skip((page - 1) * limit).limit(limit).toArray();
    res.json(toSuccess('Active service assignments fetched.', { assignments, total, page, pages: Math.max(1, Math.ceil(total / limit)) }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load active service assignments.', data: null, error: String(error) });
  }
});

router.get('/delivery/activity-monitoring', async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.max(1, Number(req.query.limit || 25));
    const total = await getDb().collection(DELIVERY_ACTIVITY).countDocuments({});
    const logs = await getDb().collection(DELIVERY_ACTIVITY).find({}).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).toArray();
    res.json(toSuccess('Delivery activity fetched.', { logs, total, page, pages: Math.max(1, Math.ceil(total / limit)) }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load delivery activity.', data: null, error: String(error) });
  }
});

router.get('/service/activity-monitoring', async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.max(1, Number(req.query.limit || 25));
    const total = await getDb().collection(SERVICE_ACTIVITY).countDocuments({});
    const logs = await getDb().collection(SERVICE_ACTIVITY).find({}).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).toArray();
    res.json(toSuccess('Service activity fetched.', { logs, total, page, pages: Math.max(1, Math.ceil(total / limit)) }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load service activity.', data: null, error: String(error) });
  }
});

router.get('/delivery/analytics', async (_req, res) => {
  try {
    const workers = await getDb().collection(DELIVERY_WORKERS).find({}).toArray();
    const assignments = await getDb().collection(DELIVERY_ASSIGNMENTS).find({}).toArray();
    res.json(toSuccess('Delivery analytics fetched.', {
      stats: {
        totalWorkers: workers.length,
        activeWorkers: workers.filter((worker) => ['active', 'online', 'busy'].includes(String(worker.status || '').toLowerCase())).length,
        suspendedWorkers: workers.filter((worker) => ['suspended', 'blocked'].includes(String(worker.status || '').toLowerCase())).length,
        activeAssignments: assignments.filter((assignment) => ['assigned', 'accepted', 'picked_up', 'in_transit'].includes(String(assignment.status || '').toLowerCase())).length,
        completedAssignments: assignments.filter((assignment) => ['delivered', 'completed'].includes(String(assignment.status || '').toLowerCase())).length,
      },
    }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load delivery analytics.', data: null, error: String(error) });
  }
});

router.get('/service/analytics', async (_req, res) => {
  try {
    const workers = await getDb().collection(SERVICE_WORKERS).find({}).toArray();
    const assignments = await getDb().collection(SERVICE_ASSIGNMENTS).find({}).toArray();
    res.json(toSuccess('Service analytics fetched.', {
      stats: {
        totalWorkers: workers.length,
        activeWorkers: workers.filter((worker) => ['active', 'online', 'busy'].includes(String(worker.status || '').toLowerCase())).length,
        suspendedWorkers: workers.filter((worker) => ['suspended', 'blocked'].includes(String(worker.status || '').toLowerCase())).length,
        activeAssignments: assignments.filter((assignment) => ['assigned', 'accepted', 'in_progress', 'paused'].includes(String(assignment.status || '').toLowerCase())).length,
        completedAssignments: assignments.filter((assignment) => ['completed'].includes(String(assignment.status || '').toLowerCase())).length,
      },
    }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load service analytics.', data: null, error: String(error) });
  }
});

router.get('/delivery/cod/status', async (_req, res) => {
  try {
    const assignments = await getDb().collection(DELIVERY_ASSIGNMENTS).find({ isCOD: true }).toArray();
    const totalDue = assignments.reduce((sum, assignment) => sum + Number(assignment.codAmount || 0), 0);
    res.json(toSuccess('COD summary fetched.', { summary: { totalDue, totalCollected: 0, pending: totalDue } }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load COD summary.', data: null, error: String(error) });
  }
});

router.get('/delivery/notifications', async (_req, res) => {
  try {
    const notifications = await getDb().collection(DELIVERY_NOTIFICATIONS).find({}).sort({ createdAt: -1 }).limit(100).toArray();
    res.json(toSuccess('Delivery notifications fetched.', { notifications }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load delivery notifications.', data: null, error: String(error) });
  }
});

router.get('/service/notifications', async (_req, res) => {
  try {
    const notifications = await getDb().collection(SERVICE_NOTIFICATIONS).find({}).sort({ createdAt: -1 }).limit(100).toArray();
    res.json(toSuccess('Service notifications fetched.', { notifications }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load service notifications.', data: null, error: String(error) });
  }
});

router.get('/service/work-sessions', async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.max(1, Number(req.query.limit || 25));
    const total = await getDb().collection(SERVICE_STATUS_LOGS).countDocuments({});
    const logs = await getDb().collection(SERVICE_STATUS_LOGS).find({}).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).toArray();
    res.json(toSuccess('Service work sessions fetched.', { logs, total, page, pages: Math.max(1, Math.ceil(total / limit)) }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load work sessions.', data: null, error: String(error) });
  }
});

router.get('/delivery/status-logs', async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.max(1, Number(req.query.limit || 25));
    const total = await getDb().collection(DELIVERY_STATUS_LOGS).countDocuments({});
    const logs = await getDb().collection(DELIVERY_STATUS_LOGS).find({}).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).toArray();
    res.json(toSuccess('Delivery status logs fetched.', { logs, total, page, pages: Math.max(1, Math.ceil(total / limit)) }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load delivery status logs.', data: null, error: String(error) });
  }
});

router.get('/service/status-logs', async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.max(1, Number(req.query.limit || 25));
    const total = await getDb().collection(SERVICE_STATUS_LOGS).countDocuments({});
    const logs = await getDb().collection(SERVICE_STATUS_LOGS).find({}).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).toArray();
    res.json(toSuccess('Service status logs fetched.', { logs, total, page, pages: Math.max(1, Math.ceil(total / limit)) }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load service status logs.', data: null, error: String(error) });
  }
});

router.get('/delivery/locations', async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.max(1, Number(req.query.limit || 25));
    const total = await getDb().collection(DELIVERY_LOCATIONS).countDocuments({});
    const locations = await getDb().collection(DELIVERY_LOCATIONS).find({}).sort({ recordedAt: -1 }).skip((page - 1) * limit).limit(limit).toArray();
    res.json(toSuccess('Delivery locations fetched.', { locations, total, page, pages: Math.max(1, Math.ceil(total / limit)) }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load delivery locations.', data: null, error: String(error) });
  }
});

router.get('/service/locations', async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.max(1, Number(req.query.limit || 25));
    const total = await getDb().collection(SERVICE_LOCATIONS).countDocuments({});
    const locations = await getDb().collection(SERVICE_LOCATIONS).find({}).sort({ recordedAt: -1 }).skip((page - 1) * limit).limit(limit).toArray();
    res.json(toSuccess('Service locations fetched.', { locations, total, page, pages: Math.max(1, Math.ceil(total / limit)) }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load service locations.', data: null, error: String(error) });
  }
});

export default router;
