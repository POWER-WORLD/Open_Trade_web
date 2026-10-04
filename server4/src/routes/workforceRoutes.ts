import { Router } from 'express';
import crypto from 'crypto';

import prisma from '../database/prisma';
import { getWorkforceDb } from '../database/mongodb';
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
const DELIVERY_AGENT_SUSPENSIONS = 'delivery_agent_suspensions';
const DELIVERY_AGENT_STATUS_LOGS = 'delivery_agent_status_logs';
const DELIVERY_ASSIGNMENT_LOGS = 'delivery_assignment_logs';
const DELIVERY_STATUS_LOGS = 'delivery_status_logs';
const DELIVERY_COD_SETTLEMENTS = 'delivery_cod_settlements';
const SERVICE_STATUS_LOGS = 'service_status_logs';
const DELIVERY_LOCATIONS = 'delivery_locations';
const SERVICE_LOCATIONS = 'service_locations';

function getDb() {
  return getWorkforceDb();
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

async function generateUniqueWorkerId(rolePrefix: string, prismaModel: 'deliveryAgent' | 'serviceOperator'): Promise<string> {
  const collectionName = prismaModel === 'deliveryAgent' ? DELIVERY_WORKERS : SERVICE_WORKERS;
  const mongoCount = await getDb().collection(collectionName).countDocuments({});
  let count = mongoCount;
  try {
    const pgCount = await (prisma as any)[prismaModel].count();
    count = Math.max(mongoCount, pgCount);
  } catch {}

  let candidate = nextId(rolePrefix, count);
  let attempts = 0;
  const idField = prismaModel === 'deliveryAgent' ? 'agentId' : 'operatorId';
  while (attempts < 50) {
    try {
      const existingPg = await (prisma as any)[prismaModel].findFirst({
        where: {
          OR: [
            { [idField]: candidate },
            prismaModel === 'deliveryAgent' ? { delivery_id: candidate } : { provider_id: candidate },
          ],
        },
      });
      const existingMongo = await getDb().collection(collectionName).findOne({
        $or: [{ employeeId: candidate }, { [prismaModel === 'deliveryAgent' ? 'delivery_id' : 'operator_id']: candidate }],
      });
      if (!existingPg && !existingMongo) {
        return candidate;
      }
    } catch {
      return `${rolePrefix}-${todayStamp()}-${Date.now().toString().slice(-4)}`;
    }
    count++;
    candidate = nextId(rolePrefix, count);
    attempts++;
  }
  return `${rolePrefix}-${todayStamp()}-${Date.now().toString().slice(-4)}`;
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
  const delivery_full_name = clean(document.delivery_full_name || document.fullName || draft.fullName);
  const delivery_email = clean(document.delivery_email || document.email || draft.email);
  const delivery_phone_number = clean(document.delivery_phone_number || document.phone || draft.phone);
  const delivery_vehicle_type = clean(document.delivery_vehicle_type || document.vehicleType || draft.delivery_vehicle_type || draft.vehicleType);
  const delivery_vehicle_number = clean(document.delivery_vehicle_number || document.vehicleNumber || draft.delivery_vehicle_number || draft.vehicleNumber);
  const delivery_id = (document.delivery_id || document.employeeId) ?? null;
  const delivery_status = String(document.delivery_status || document.status || 'pending');

  return {
    delivery_id,
    delivery_full_name,
    delivery_email,
    delivery_phone_number,
    delivery_vehicle_type,
    delivery_vehicle_number,
    delivery_status,
    fullName: delivery_full_name,
    email: delivery_email,
    phone: delivery_phone_number,
    status: delivery_status,
    shopId: clean(document.shopId || draft.shopId),
    shopName: clean(document.shopName || draft.shopName),
    sellerId: clean(document.sellerId || draft.sellerId),
    applicationId: String(document.applicationId || document.applicationNumber || document._id),
    role: document.role,
    address: clean(document.address || draft.address),
    city: clean(document.city || draft.city),
    state: clean(document.state || draft.state),
    country: clean(document.country || draft.country),
    address_pin_code: clean(document.address_pin_code || document.pincode || draft.pincode || draft.address_pin_code),
    activatedAt: document.activatedAt ?? null,
    rejectionReason: document.rejectionReason ?? null,
    reviewNotes: document.reviewNotes ?? null,
    resubmissionRequiredFor: Array.isArray(document.resubmissionRequiredFor) ? document.resubmissionRequiredFor : [],
    verificationChecklist: document.verificationChecklist || null,
    trustScore: Number(document.trustScore ?? 0),
    compensationRate: document.compensationRate || null,
    verifiedBy: document.verifiedBy || null,
    temporaryPassword: document.temporaryPassword || null,
    serviceCategories: normalizeList(document.serviceCategories ?? draft.serviceCategories),
    experienceYears: Number(document.experienceYears ?? draft.experienceYears ?? draft.yearsOfExperience ?? 0),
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
  const delivery_id = String(profile.delivery_id || document.delivery_id || profile.employeeId || document.employeeId || '');
  const delivery_full_name = String(profile.delivery_full_name || document.delivery_full_name || profile.fullName || document.fullName || profile.name || document.name || '');
  const delivery_email = String(profile.delivery_email || document.delivery_email || profile.email || document.email || '');
  const delivery_phone_number = String(profile.delivery_phone_number || document.delivery_phone_number || profile.phone || document.phone || '');
  const delivery_vehicle_type = String(profile.delivery_vehicle_type || document.delivery_vehicle_type || profile.vehicleType || document.vehicleType || '');
  const delivery_vehicle_number = String(profile.delivery_vehicle_number || document.delivery_vehicle_number || profile.vehicleNumber || document.vehicleNumber || '');
  const delivery_status = String(profile.delivery_status || document.delivery_status || profile.status || document.status || 'active');
  const delivery_rating = Number(profile.delivery_rating ?? document.delivery_rating ?? document.rating ?? profile.customerRating ?? profile.rating ?? 0);
  const delivery_latitude = profile.delivery_latitude ?? document.delivery_latitude ?? null;
  const delivery_longitude = profile.delivery_longitude ?? document.delivery_longitude ?? null;
  const delivery_is_available = Boolean(profile.delivery_is_available ?? document.delivery_is_available ?? document.isOnline ?? true);

  return {
    _id: String(document._id || profile._id || delivery_id),
    delivery_id,
    employeeId: delivery_id,
    delivery_full_name,
    fullName: delivery_full_name,
    name: delivery_full_name,
    delivery_email,
    email: delivery_email,
    delivery_phone_number,
    phone: delivery_phone_number,
    delivery_vehicle_type,
    delivery_vehicle_number,
    delivery_status,
    status: delivery_status,
    delivery_rating,
    delivery_latitude,
    delivery_longitude,
    delivery_is_available,
    shopId: String(profile.shopId || document.shopId || ''),
    shopName: String(profile.shopName || document.shopName || ''),
    sellerId: String(profile.sellerId || document.sellerId || ''),
    city: String(profile.city || document.city || ''),
    state: String(profile.state || document.state || ''),
    address: String(profile.address || document.address || ''),
    profileImage: String(profile.profileImage || document.profileImage || ''),
    vehicleModel: String(profile.vehicleModel || document.vehicleModel || ''),
    deliveryType: String(profile.deliveryType || document.deliveryType || ''),
    operationalStatus: String(profile.operationalStatus || document.operationalStatus || ''),
    shiftInfo: profile.shiftInfo ?? document.shiftInfo ?? null,
    currentWorkload: Number(profile.currentWorkload ?? document.currentWorkload ?? 0),
    assignedRegions: normalizeList(profile.assignedRegions || document.assignedRegions),
    completedDeliveries: Number(profile.completedDeliveries ?? document.completedDeliveries ?? document.totalDeliveries ?? 0),
    failedDeliveries: Number(profile.failedDeliveries ?? document.failedDeliveries ?? 0),
    deliveryCompletionRate: Number(profile.deliveryCompletionRate ?? document.deliveryCompletionRate ?? 0),
    totalCODCollected: Number(profile.totalCODCollected ?? document.totalCODCollected ?? 0),
    totalEarnings: Number(profile.totalEarnings ?? document.totalEarnings ?? 0),
    accountActivatedAt: profile.accountActivatedAt ?? document.accountActivatedAt ?? null,
    lastLoginAt: profile.lastLoginAt ?? null,
    lastLogoutAt: profile.lastLogoutAt ?? document.lastLogoutAt ?? null,
    deletedAt: profile.deletedAt ?? document.deletedAt ?? null,
    deletedBy: String(profile.deletedBy || document.deletedBy || ''),
    statusReason: String(profile.statusReason || profile.suspensionReason || document.reason || ''),
    statusNotes: String(profile.statusNotes || ''),
    statusChangedAt: profile.statusChangedAt ?? null,
    suspendedBy: String(profile.suspendedBy || ''),
    previousStatus: String(profile.previousStatus || ''),
    deviceHistory: Array.isArray(profile.deviceHistory) ? profile.deviceHistory : Array.isArray(document.deviceHistory) ? document.deviceHistory : [],
    suspiciousActivities: Array.isArray(profile.suspiciousActivities) ? profile.suspiciousActivities : Array.isArray(document.suspiciousActivities) ? document.suspiciousActivities : [],
    passwordResetHistory: Array.isArray(profile.passwordResetHistory) ? profile.passwordResetHistory : Array.isArray(document.passwordResetHistory) ? document.passwordResetHistory : [],
    online: Boolean(profile.online ?? document.isOnline),
  };
}

function serviceWorker(document: any, profile: any = {}) {
  const provider_id = String(profile.provider_id || document.provider_id || profile.employeeId || document.employeeId || profile.operatorId || document.operatorId || '');
  const provider_name = String(profile.provider_name || document.provider_name || profile.fullName || document.fullName || profile.name || document.name || '');
  const provider_email = String(profile.provider_email || document.provider_email || profile.email || document.email || '');
  const provider_phone_number = String(profile.provider_phone_number || document.provider_phone_number || profile.phone || document.phone || '');
  const provider_rating = Number(profile.provider_rating ?? document.provider_rating ?? document.rating ?? profile.rating ?? 0);
  const provider_experience = Number(profile.provider_experience ?? document.provider_experience ?? document.experienceYears ?? profile.experienceYears ?? 0);
  const provider_status = String(profile.provider_status || document.provider_status || profile.status || document.status || 'active');

  return {
    _id: String(document._id || profile._id || provider_id),
    provider_id,
    employeeId: provider_id,
    operatorId: provider_id,
    provider_name,
    fullName: provider_name,
    name: provider_name,
    provider_email,
    email: provider_email,
    provider_phone_number,
    phone: provider_phone_number,
    provider_rating,
    provider_experience,
    provider_status,
    status: provider_status,
    shopId: String(profile.shopId || document.shopId || ''),
    shopName: String(profile.shopName || document.shopName || ''),
    sellerId: String(profile.sellerId || document.sellerId || ''),
    city: String(profile.city || document.city || ''),
    state: String(profile.state || document.state || ''),
    address: String(profile.address || document.address || ''),
    profileImage: String(profile.profileImage || document.profileImage || ''),
    emergencyContact: profile.emergencyContact ?? document.emergencyContact ?? null,
    documents: Array.isArray(profile.documents) ? profile.documents : Array.isArray(document.documents) ? document.documents : [],
    certifications: Array.isArray(profile.certifications) ? profile.certifications : Array.isArray(document.certifications) ? document.certifications : [],
    experienceYears: provider_experience,
    expertiseLevel: String(profile.expertiseLevel || document.expertiseLevel || ''),
    supportedServiceTypes: normalizeList(profile.supportedServiceTypes || document.supportedServiceTypes),
    serviceCategories: normalizeList(profile.serviceCategories || document.serviceCategories),
    assignedRegions: normalizeList(profile.assignedRegions || document.assignedRegions),
    completedServices: Number(profile.completedServices ?? document.completedServices ?? document.totalServices ?? 0),
    earnings: Number(profile.earnings ?? document.earnings ?? 0),
    accountActivatedAt: profile.accountActivatedAt ?? document.accountActivatedAt ?? null,
    lastLoginAt: profile.lastLoginAt ?? null,
    lastLogoutAt: profile.lastLogoutAt ?? document.lastLogoutAt ?? null,
    deletedAt: profile.deletedAt ?? document.deletedAt ?? null,
    deletedBy: String(profile.deletedBy || document.deletedBy || ''),
    passwordResetHistory: Array.isArray(profile.passwordResetHistory) ? profile.passwordResetHistory : Array.isArray(document.passwordResetHistory) ? document.passwordResetHistory : [],
    deviceHistory: Array.isArray(profile.deviceHistory) ? profile.deviceHistory : Array.isArray(document.deviceHistory) ? document.deviceHistory : [],
    suspiciousActivities: Array.isArray(profile.suspiciousActivities) ? profile.suspiciousActivities : Array.isArray(document.suspiciousActivities) ? document.suspiciousActivities : [],
    online: Boolean(profile.online ?? document.isAvailable ?? document.isOnline),
  };
}

function setIfDefined(target: Record<string, unknown>, key: string, value: unknown, transform?: (input: unknown) => unknown) {
  if (value === undefined || value === null) {
    return;
  }

  const nextValue = transform ? transform(value) : value;

  if (nextValue === undefined || nextValue === null) {
    return;
  }

  if (typeof nextValue === 'string' && nextValue.trim().length === 0) {
    return;
  }

  target[key] = nextValue;
}

async function syncPrismaDeliveryAgent(delivery_id: string, body: Record<string, unknown>, delivery_status?: string, passwordHash?: string) {
  const updateData: Record<string, unknown> = {};

  const name = body.delivery_full_name || body.fullName;
  const email = body.delivery_email || body.email;
  const phone = body.delivery_phone_number || body.phone;

  setIfDefined(updateData, 'delivery_full_name', name, clean);
  setIfDefined(updateData, 'name', name, clean);
  setIfDefined(updateData, 'delivery_email', email, clean);
  setIfDefined(updateData, 'email', email, clean);
  setIfDefined(updateData, 'delivery_phone_number', phone, clean);
  setIfDefined(updateData, 'phone', phone, clean);

  if (delivery_status) {
    updateData.delivery_status = delivery_status;
    updateData.status = delivery_status;
  }

  if (passwordHash) {
    updateData.delivery_password_hash = passwordHash;
    updateData.passwordHash = passwordHash;
  }

  if (Object.keys(updateData).length > 0) {
    await (prisma as any).deliveryAgent.updateMany({
      where: {
        OR: [
          { delivery_id },
          { id: delivery_id },
        ],
      },
      data: updateData,
    });
  }
}

async function syncPrismaServiceOperator(provider_id: string, body: Record<string, unknown>, provider_status?: string, passwordHash?: string) {
  const updateData: Record<string, unknown> = {};

  const name = body.provider_name || body.fullName;
  const email = body.provider_email || body.email;
  const phone = body.provider_phone_number || body.phone;

  setIfDefined(updateData, 'provider_name', name, clean);
  setIfDefined(updateData, 'name', name, clean);
  setIfDefined(updateData, 'provider_email', email, clean);
  setIfDefined(updateData, 'email', email, clean);
  setIfDefined(updateData, 'provider_phone_number', phone, clean);
  setIfDefined(updateData, 'phone', phone, clean);

  if (provider_status) {
    updateData.provider_status = provider_status;
    updateData.status = provider_status;
  }

  if (passwordHash) {
    updateData.passwordHash = passwordHash;
  }

  if (Object.keys(updateData).length > 0) {
    await (prisma as any).serviceOperator.updateMany({
      where: {
        OR: [
          { provider_id },
          { operatorId: provider_id },
          { id: provider_id },
        ],
      },
      data: updateData,
    });
  }
}

async function updateDeliveryWorkerProfile(employeeId: string, body: Record<string, unknown>, forcedStatus?: string) {
  const workerCollection = getDb().collection(DELIVERY_WORKERS);
  const worker = await workerCollection.findOne({ employeeId });

  if (!worker) {
    throw new Error('Delivery agent not found.');
  }

  const previousStatus = String(worker.delivery_status || worker.status || 'active');
  const status = clean(forcedStatus || body.delivery_status || body.status || body.newStatus || body.action || previousStatus) || previousStatus;
  const adminId = String(body.adminId || body.performedBy || 'admin');
  const reason = clean(body.reason || body.statusReason || body.reviewNotes || body.notes || `Status changed to ${status}`);
  const notes = clean(body.notes || body.reviewNotes);
  const now = new Date().toISOString();
  const updatePayload: Record<string, unknown> = { updatedAt: now };

  const fullName = body.delivery_full_name || body.fullName;
  const email = body.delivery_email || body.email;
  const phone = body.delivery_phone_number || body.phone;
  const delivery_vehicle_type = body.delivery_vehicle_type;
  const delivery_vehicle_number = body.delivery_vehicle_number;
  const profileImage = body.delivery_profile_image || body.profileImage;

  setIfDefined(updatePayload, 'delivery_full_name', fullName, clean);
  setIfDefined(updatePayload, 'fullName', fullName, clean);
  setIfDefined(updatePayload, 'delivery_email', email, clean);
  setIfDefined(updatePayload, 'email', email, clean);
  setIfDefined(updatePayload, 'delivery_phone_number', phone, clean);
  setIfDefined(updatePayload, 'phone', phone, clean);
  setIfDefined(updatePayload, 'city', body.city, clean);
  setIfDefined(updatePayload, 'state', body.state, clean);
  setIfDefined(updatePayload, 'address', body.address, clean);
  setIfDefined(updatePayload, 'delivery_profile_image', profileImage, clean);
  setIfDefined(updatePayload, 'profileImage', profileImage, clean);
  setIfDefined(updatePayload, 'governmentId', body.governmentId, clean);
  setIfDefined(updatePayload, 'emergencyContact', body.emergencyContact);
  setIfDefined(updatePayload, 'delivery_vehicle_type', delivery_vehicle_type, clean);
  setIfDefined(updatePayload, 'delivery_vehicle_number', delivery_vehicle_number, clean);
  setIfDefined(updatePayload, 'vehicleModel', body.vehicleModel, clean);
  setIfDefined(updatePayload, 'deliveryType', body.deliveryType, clean);
  setIfDefined(updatePayload, 'operationalStatus', body.operationalStatus, clean);
  setIfDefined(updatePayload, 'shiftInfo', body.shiftInfo);
  setIfDefined(updatePayload, 'currentWorkload', body.currentWorkload, Number);
  setIfDefined(updatePayload, 'assignedRegions', body.assignedRegions, normalizeList);
  setIfDefined(updatePayload, 'deviceHistory', body.deviceHistory);
  setIfDefined(updatePayload, 'suspiciousActivities', body.suspiciousActivities);
  setIfDefined(updatePayload, 'passwordResetHistory', body.passwordResetHistory);
  setIfDefined(updatePayload, 'online', body.online, Boolean);
  setIfDefined(updatePayload, 'lastLoginAt', body.lastLoginAt);
  setIfDefined(updatePayload, 'accountActivatedAt', body.accountActivatedAt);
  setIfDefined(updatePayload, 'delivery_rating', body.delivery_rating || body.customerRating, Number);
  setIfDefined(updatePayload, 'completedDeliveries', body.completedDeliveries, Number);
  setIfDefined(updatePayload, 'failedDeliveries', body.failedDeliveries, Number);
  setIfDefined(updatePayload, 'deliveryCompletionRate', body.deliveryCompletionRate, Number);
  setIfDefined(updatePayload, 'totalCODCollected', body.totalCODCollected, Number);
  setIfDefined(updatePayload, 'totalEarnings', body.totalEarnings, Number);

  if (status && status !== previousStatus) {
    updatePayload.delivery_status = status;
    updatePayload.status = status;
    updatePayload.previousStatus = previousStatus;
    updatePayload.statusChangedAt = now;
    updatePayload.statusReason = reason;
    updatePayload.statusNotes = notes;

    if (['suspended', 'blocked', 'unavailable'].includes(status)) {
      updatePayload.suspendedBy = adminId;
    }
  }

  // 1. Authoritative sync to Delivery Neon (SSOT)
  await syncPrismaDeliveryAgent(employeeId, body, status, typeof body.passwordHash === 'string' ? String(body.passwordHash) : undefined);

  // 2. Project operational changes to Workforce Mongo (strip passwords)
  await workerCollection.updateOne(
    { employeeId },
    {
      $set: updatePayload,
      $unset: { passwordHash: '', hashedPassword: '', password: '' }
    }
  );

  if (status && status !== previousStatus) {
    await writeStatusLog(DELIVERY_AGENT_STATUS_LOGS, {
      statusLogId: nextId('DLV-STS', await getDb().collection(DELIVERY_AGENT_STATUS_LOGS).countDocuments({})),
      employeeId,
      delivery_id: employeeId,
      previousStatus,
      newStatus: status,
      reason,
      performedBy: adminId,
    });

    if (['suspended', 'blocked', 'unavailable'].includes(status)) {
      await writeStatusLog(DELIVERY_AGENT_SUSPENSIONS, {
        suspensionId: nextId('DLV-SUS', await getDb().collection(DELIVERY_AGENT_SUSPENSIONS).countDocuments({})),
        employeeId,
        previousStatus,
        currentStatus: status,
        reason,
        notes,
        performedBy: adminId,
        suspendedAt: now,
        statusChangedAt: now,
      });
    }

    await writeActivity(DELIVERY_ACTIVITY, {
      employeeId,
      action: 'worker_status_changed',
      adminId,
      details: { previousStatus, status, reason, notes },
    });
  } else if (Object.keys(updatePayload).length > 1) {
    await writeActivity(DELIVERY_ACTIVITY, {
      employeeId,
      action: 'profile_update',
      adminId,
      details: { changedFields: Object.keys(updatePayload).filter((key) => key !== 'updatedAt') },
    });
  }

  const updatedWorker = await workerCollection.findOne({ employeeId });
  return deliveryWorker(updatedWorker || worker, updatedWorker || worker);
}

async function updateServiceWorkerProfile(employeeId: string, body: Record<string, unknown>, forcedStatus?: string) {
  const workerCollection = getDb().collection(SERVICE_WORKERS);
  const worker = await workerCollection.findOne({ employeeId });

  if (!worker) {
    throw new Error('Service executor not found.');
  }

  const previousStatus = String(worker.status || 'active');
  const status = clean(forcedStatus || body.status || body.newStatus || body.action || previousStatus) || previousStatus;
  const adminId = String(body.adminId || body.performedBy || 'admin');
  const reason = clean(body.reason || body.statusReason || body.reviewNotes || body.notes || `Status changed to ${status}`);
  const notes = clean(body.notes || body.reviewNotes);
  const now = new Date().toISOString();
  const updatePayload: Record<string, unknown> = { updatedAt: now };

  setIfDefined(updatePayload, 'provider_name', body.provider_name || body.fullName, clean);
  setIfDefined(updatePayload, 'provider_email', body.provider_email || body.email, clean);
  setIfDefined(updatePayload, 'provider_phone_number', body.provider_phone_number || body.phone, clean);
  setIfDefined(updatePayload, 'city', body.city, clean);
  setIfDefined(updatePayload, 'state', body.state, clean);
  setIfDefined(updatePayload, 'address', body.address, clean);
  setIfDefined(updatePayload, 'profileImage', body.profileImage, clean);
  setIfDefined(updatePayload, 'emergencyContact', body.emergencyContact);
  setIfDefined(updatePayload, 'serviceCategories', body.serviceCategories, normalizeList);
  setIfDefined(updatePayload, 'assignedRegions', body.assignedRegions, normalizeList);
  setIfDefined(updatePayload, 'certifications', body.certifications);
  setIfDefined(updatePayload, 'documents', body.documents);
  setIfDefined(updatePayload, 'provider_experience', body.provider_experience || body.experienceYears, Number);
  setIfDefined(updatePayload, 'experienceYears', body.provider_experience || body.experienceYears, Number);
  setIfDefined(updatePayload, 'expertiseLevel', body.expertiseLevel, clean);
  setIfDefined(updatePayload, 'supportedServiceTypes', body.supportedServiceTypes, normalizeList);
  setIfDefined(updatePayload, 'deviceHistory', body.deviceHistory);
  setIfDefined(updatePayload, 'suspiciousActivities', body.suspiciousActivities);
  setIfDefined(updatePayload, 'passwordResetHistory', body.passwordResetHistory);
  setIfDefined(updatePayload, 'online', body.online, Boolean);
  setIfDefined(updatePayload, 'lastLoginAt', body.lastLoginAt);
  setIfDefined(updatePayload, 'accountActivatedAt', body.accountActivatedAt);
  setIfDefined(updatePayload, 'provider_rating', body.provider_rating || body.rating, Number);
  setIfDefined(updatePayload, 'completedServices', body.completedServices, Number);
  setIfDefined(updatePayload, 'earnings', body.earnings, Number);

  if (status && status !== previousStatus) {
    updatePayload.provider_status = status;
    updatePayload.status = status;
    updatePayload.previousStatus = previousStatus;
    updatePayload.statusChangedAt = now;
    updatePayload.statusReason = reason;
    updatePayload.statusNotes = notes;

    if (['suspended', 'blocked', 'unavailable'].includes(status)) {
      updatePayload.suspendedBy = adminId;
    }
  }

  // 1. Authoritative sync to Delivery Neon (SSOT)
  await syncPrismaServiceOperator(employeeId, body, status, typeof body.passwordHash === 'string' ? String(body.passwordHash) : undefined);

  // 2. Project operational changes to Workforce Mongo (strip passwords)
  await workerCollection.updateOne(
    { employeeId },
    {
      $set: updatePayload,
      $unset: { passwordHash: '', hashedPassword: '', password: '' }
    }
  );

  if (status && status !== previousStatus) {
    await writeStatusLog(SERVICE_STATUS_LOGS, {
      statusLogId: nextId('SRV-STS', await getDb().collection(SERVICE_STATUS_LOGS).countDocuments({})),
      employeeId,
      previousStatus,
      newStatus: status,
      reason,
      performedBy: adminId,
    });

    await writeActivity(SERVICE_ACTIVITY, {
      employeeId,
      action: 'worker_status_changed',
      adminId,
      details: { previousStatus, status, reason, notes },
    });
  } else if (Object.keys(updatePayload).length > 1) {
    await writeActivity(SERVICE_ACTIVITY, {
      employeeId,
      action: 'profile_update',
      adminId,
      details: { changedFields: Object.keys(updatePayload).filter((key) => key !== 'updatedAt') },
    });
  }

  const updatedWorker = await workerCollection.findOne({ employeeId });
  return serviceWorker(updatedWorker || worker, updatedWorker || worker);
}

async function resetDeliveryWorkerPassword(employeeId: string, newPassword: string, adminId: string) {
  const workerCollection = getDb().collection(DELIVERY_WORKERS);
  const worker = await workerCollection.findOne({ employeeId });

  if (!worker) {
    throw new Error('Delivery agent not found.');
  }

  const passwordHash = hashPassword(newPassword);
  const now = new Date().toISOString();
  const historyEntry = { resetAt: now, performedBy: adminId };
  const existingHistory = Array.isArray(worker.passwordResetHistory) ? worker.passwordResetHistory : [];

  // 1. Authoritative password update in Delivery Neon (SSOT)
  await syncPrismaDeliveryAgent(employeeId, {}, String(worker.status || 'active'), passwordHash);

  // 2. Update Mongo operational record (history only, no credentials stored)
  await workerCollection.updateOne(
    { employeeId },
    {
      $set: {
        updatedAt: now,
        passwordResetHistory: [...existingHistory, historyEntry],
      },
      $unset: {
        passwordHash: '',
        hashedPassword: '',
        password: '',
      },
    },
  );

  await writeActivity(DELIVERY_ACTIVITY, {
    employeeId,
    action: 'password_reset',
    adminId,
    details: { resetAt: now },
  });

  return {
    employeeId,
    passwordResetHistory: [...existingHistory, historyEntry],
  };
}

async function resetServiceWorkerPassword(employeeId: string, newPassword: string, adminId: string) {
  const workerCollection = getDb().collection(SERVICE_WORKERS);
  const worker = await workerCollection.findOne({ employeeId });

  if (!worker) {
    throw new Error('Service executor not found.');
  }

  const passwordHash = hashPassword(newPassword);
  const now = new Date().toISOString();
  const historyEntry = { resetAt: now, performedBy: adminId };
  const existingHistory = Array.isArray(worker.passwordResetHistory) ? worker.passwordResetHistory : [];

  // 1. Authoritative password update in Delivery Neon (SSOT)
  await syncPrismaServiceOperator(employeeId, {}, String(worker.status || 'active'), passwordHash);

  // 2. Update Mongo operational record (history only, no credentials stored)
  await workerCollection.updateOne(
    { employeeId },
    {
      $set: {
        updatedAt: now,
        passwordResetHistory: [...existingHistory, historyEntry],
      },
      $unset: {
        passwordHash: '',
        hashedPassword: '',
        password: '',
      },
    },
  );

  await writeActivity(SERVICE_ACTIVITY, {
    employeeId,
    action: 'password_reset',
    adminId,
    details: { resetAt: now },
  });

  return {
    employeeId,
    passwordResetHistory: [...existingHistory, historyEntry],
  };
}

async function softDeleteDeliveryWorker(employeeId: string, adminId: string) {
  const workerCollection = getDb().collection(DELIVERY_WORKERS);
  const worker = await workerCollection.findOne({ employeeId });

  if (!worker) {
    throw new Error('Delivery agent not found.');
  }

  const now = new Date().toISOString();
  await workerCollection.updateOne(
    { employeeId },
    {
      $set: {
        status: 'deleted',
        deletedAt: now,
        deletedBy: adminId,
        online: false,
        updatedAt: now,
      },
    },
  );

  await syncPrismaDeliveryAgent(employeeId, {}, 'deleted');

  await writeActivity(DELIVERY_ACTIVITY, {
    employeeId,
    action: 'worker_deleted',
    adminId,
    details: { deletedAt: now },
  });

  return { employeeId, status: 'deleted', deletedAt: now };
}

async function softDeleteServiceWorker(employeeId: string, adminId: string) {
  const workerCollection = getDb().collection(SERVICE_WORKERS);
  const worker = await workerCollection.findOne({ employeeId });

  if (!worker) {
    throw new Error('Service executor not found.');
  }

  const now = new Date().toISOString();
  await workerCollection.updateOne(
    { employeeId },
    {
      $set: {
        status: 'deleted',
        deletedAt: now,
        deletedBy: adminId,
        online: false,
        updatedAt: now,
      },
    },
  );

  await syncPrismaServiceOperator(employeeId, {}, 'deleted');

  await writeActivity(SERVICE_ACTIVITY, {
    employeeId,
    action: 'worker_deleted',
    adminId,
    details: { deletedAt: now },
  });

  return { employeeId, status: 'deleted', deletedAt: now };
}

async function deleteDeliveryWorkerPermanent(employeeId: string, adminId: string) {
  const db = getDb();
  const worker = await db.collection(DELIVERY_WORKERS).findOne({
    $or: [{ employeeId }, { delivery_id: employeeId }, { agentId: employeeId }],
  });

  const email = String(worker?.email || worker?.delivery_email || '').toLowerCase().trim();
  const phone = String(worker?.phone || worker?.delivery_phone_number || '').trim();

  // 1. Delete from PostgreSQL Neon canonical table (DeliveryAgent)
  try {
    const orConditions: any[] = [
      { agentId: employeeId },
      { delivery_id: employeeId },
    ];
    if (email) {
      orConditions.push({ email }, { delivery_email: email });
    }
    await (prisma as any).deliveryAgent.deleteMany({
      where: { OR: orConditions },
    });
  } catch (pgError) {
    console.warn(`[deleteDeliveryWorkerPermanent] Warning deleting from Postgres for ${employeeId}:`, pgError);
  }

  // 2. Delete all records from MongoDB across collections
  const mongoIdQueries: any[] = [
    { employeeId },
    { delivery_id: employeeId },
    { agentId: employeeId },
  ];
  if (email) mongoIdQueries.push({ email }, { delivery_email: email });
  if (phone) mongoIdQueries.push({ phone }, { delivery_phone_number: phone });

  await db.collection(DELIVERY_WORKERS).deleteMany({ $or: mongoIdQueries });
  await db.collection(DELIVERY_APPLICATIONS).deleteMany({ $or: mongoIdQueries });
  await db.collection(DELIVERY_ASSIGNMENTS).deleteMany({
    $or: [
      { employeeId },
      { delivery_id: employeeId },
      { agentId: employeeId },
    ],
  });
  await db.collection(DELIVERY_ACTIVITY).deleteMany({ employeeId });
  await db.collection(DELIVERY_AGENT_STATUS_LOGS).deleteMany({ employeeId });
  await db.collection(DELIVERY_AGENT_SUSPENSIONS).deleteMany({ employeeId });
  await db.collection(DELIVERY_ASSIGNMENT_LOGS).deleteMany({ employeeId });

  return { employeeId, purged: true, deletedAt: new Date().toISOString(), deletedBy: adminId };
}

async function deleteServiceWorkerPermanent(employeeId: string, adminId: string) {
  const db = getDb();
  const worker = await db.collection(SERVICE_WORKERS).findOne({
    $or: [{ employeeId }, { provider_id: employeeId }, { operatorId: employeeId }],
  });

  const email = String(worker?.email || worker?.provider_email || '').toLowerCase().trim();
  const phone = String(worker?.phone || worker?.provider_phone_number || '').trim();

  // 1. Delete from PostgreSQL Neon canonical table (ServiceOperator)
  try {
    const orConditions: any[] = [
      { operatorId: employeeId },
      { provider_id: employeeId },
    ];
    if (email) {
      orConditions.push({ email }, { provider_email: email });
    }
    await (prisma as any).serviceOperator.deleteMany({
      where: { OR: orConditions },
    });
  } catch (pgError) {
    console.warn(`[deleteServiceWorkerPermanent] Warning deleting from Postgres for ${employeeId}:`, pgError);
  }

  // 2. Delete all records from MongoDB across collections
  const mongoIdQueries: any[] = [
    { employeeId },
    { provider_id: employeeId },
    { operatorId: employeeId },
  ];
  if (email) mongoIdQueries.push({ email }, { provider_email: email });
  if (phone) mongoIdQueries.push({ phone }, { provider_phone_number: phone });

  await db.collection(SERVICE_WORKERS).deleteMany({ $or: mongoIdQueries });
  await db.collection(SERVICE_APPLICATIONS).deleteMany({ $or: mongoIdQueries });
  await db.collection(SERVICE_ASSIGNMENTS).deleteMany({
    $or: [
      { employeeId },
      { provider_id: employeeId },
      { operatorId: employeeId },
    ],
  });
  await db.collection(SERVICE_ACTIVITY).deleteMany({ employeeId });
  await db.collection(SERVICE_STATUS_LOGS).deleteMany({ employeeId });

  return { employeeId, purged: true, deletedAt: new Date().toISOString(), deletedBy: adminId };
}

async function createDeliveryAgentDirect(body: Record<string, unknown>, adminId: string) {
  const db = getDb();
  const email = String(body.email || body.delivery_email || '').toLowerCase().trim();
  const phone = String(body.phone || body.delivery_phone_number || '').trim();
  const fullName = String(body.fullName || body.name || body.delivery_full_name || '').trim();

  if (!fullName) throw new Error('Full name is required.');
  if (!email) throw new Error('Email is required.');
  if (!phone) throw new Error('Phone number is required.');

  // Check if agent already exists in MongoDB
  const existingMongo = await db.collection(DELIVERY_WORKERS).findOne({
    $or: [{ email }, { delivery_email: email }, { phone }, { delivery_phone_number: phone }],
  });
  if (existingMongo) {
    throw new Error('A delivery agent with this email or phone number already exists.');
  }

  const employeeId = String(body.employeeId || await generateUniqueWorkerId('DLV', 'deliveryAgent'));

  // Temporary password (custom or secure random generated)
  const rawPassword = String(body.password || body.tempPassword || '').trim() || `OPENTRADE@${Math.floor(100000 + Math.random() * 900000)}`;
  const hashedPassword = hashPassword(rawPassword);

  const vehicleType = clean(body.vehicleType || body.delivery_vehicle_type || 'motorcycle');
  const vehicleNumber = clean(body.vehicleNumber || body.delivery_vehicle_number || '');
  const assignedRegions = normalizeList(body.assignedRegions || body.assignedZones);
  const city = clean(body.city || '');
  const state = clean(body.state || '');
  const shopId = clean(body.shopId || '');
  const shopName = clean(body.shopName || '');
  const sellerId = clean(body.sellerId || '');
  const mustChange = body.mustChangePassword !== false;
  const now = new Date().toISOString();
  const agentUuid = crypto.randomUUID();

  // 1. Neon PostgreSQL Canonical Credentials
  try {
    await (prisma as any).deliveryAgent.create({
      data: {
        id: agentUuid,
        agentId: employeeId,
        delivery_id: employeeId,
        delivery_full_name: fullName,
        name: fullName,
        delivery_email: email,
        email,
        delivery_phone_number: phone,
        phone,
        delivery_password_hash: hashedPassword,
        passwordHash: hashedPassword,
        delivery_status: 'active',
        status: 'active',
      },
    });
  } catch (err: any) {
    console.error('[createDeliveryAgentDirect] Error writing to Prisma deliveryAgent:', err);
  }

  // 2. MongoDB Operational Profile
  const agentProfile = {
    employeeId,
    delivery_id: employeeId,
    agentId: employeeId,
    delivery_full_name: fullName,
    fullName,
    delivery_email: email,
    email,
    delivery_phone_number: phone,
    phone,
    delivery_vehicle_type: vehicleType,
    delivery_vehicle_number: vehicleNumber,
    city,
    state,
    assignedRegions,
    shopId,
    shopName,
    sellerId,
    delivery_status: 'active',
    status: 'active',
    delivery_rating: 0,
    completedDeliveries: 0,
    failedDeliveries: 0,
    deliveryCompletionRate: 0,
    totalCODCollected: 0,
    totalEarnings: 0,
    online: false,
    mustChangePassword: mustChange,
    isTemporaryPassword: mustChange,
    temporaryPassword: rawPassword,
    passwordHash: hashedPassword,
    hashedPassword: hashedPassword,
    tempPasswordUsedCount: 0,
    accountActivatedAt: now,
    createdAt: now,
    updatedAt: now,
  };

  await db.collection(DELIVERY_WORKERS).insertOne(agentProfile);

  await writeActivity(DELIVERY_ACTIVITY, {
    employeeId,
    action: 'worker_created',
    adminId,
    details: { fullName, email, createdBy: adminId },
  });

  return {
    employeeId,
    fullName,
    email,
    phone,
    vehicleType,
    vehicleNumber,
    assignedRegions,
    temporaryPassword: rawPassword,
    mustChangePassword: mustChange,
    status: 'active',
    createdAt: now,
  };
}

async function createServiceExecutorDirect(body: Record<string, unknown>, adminId: string) {
  const db = getDb();
  const email = String(body.email || body.provider_email || '').toLowerCase().trim();
  const phone = String(body.phone || body.provider_phone_number || '').trim();
  const fullName = String(body.fullName || body.name || body.provider_name || '').trim();

  if (!fullName) throw new Error('Full name is required.');
  if (!email) throw new Error('Email is required.');
  if (!phone) throw new Error('Phone number is required.');

  // Check if executor already exists
  const existingMongo = await db.collection(SERVICE_WORKERS).findOne({
    $or: [{ email }, { provider_email: email }, { phone }, { provider_phone_number: phone }],
  });
  if (existingMongo) {
    throw new Error('A service executor with this email or phone number already exists.');
  }

  const employeeId = String(body.employeeId || await generateUniqueWorkerId('EXE', 'serviceOperator'));

  const rawPassword = String(body.password || body.tempPassword || '').trim() || `OPENTRADE@${Math.floor(100000 + Math.random() * 900000)}`;
  const hashedPassword = hashPassword(rawPassword);

  const skills = clean(body.skills || '');
  const experienceYears = Number(body.yearsOfExperience || body.provider_experience || 0);
  const assignedCategories = normalizeList(body.assignedCategories || body.serviceCategories);
  const assignedRegions = normalizeList(body.assignedRegions || body.assignedZones);
  const city = clean(body.city || '');
  const state = clean(body.state || '');
  const shopId = clean(body.shopId || '');
  const shopName = clean(body.shopName || '');
  const sellerId = clean(body.sellerId || '');
  const mustChange = body.mustChangePassword !== false;
  const now = new Date().toISOString();
  const opUuid = crypto.randomUUID();

  // 1. Neon PostgreSQL Canonical Credentials
  try {
    await (prisma as any).serviceOperator.create({
      data: {
        id: opUuid,
        provider_id: employeeId,
        operatorId: employeeId,
        provider_name: fullName,
        name: fullName,
        provider_email: email,
        email,
        provider_phone_number: phone,
        phone,
        passwordHash: hashedPassword,
        provider_status: 'active',
        status: 'active',
      },
    });
  } catch (err: any) {
    console.error('[createServiceExecutorDirect] Error writing to Prisma serviceOperator:', err);
  }

  // 2. MongoDB Operational Profile
  const executorProfile = {
    employeeId,
    provider_id: employeeId,
    operatorId: employeeId,
    provider_name: fullName,
    fullName,
    provider_email: email,
    email,
    provider_phone_number: phone,
    phone,
    skills,
    provider_experience: experienceYears,
    yearsOfExperience: experienceYears,
    assignedCategories,
    serviceCategories: assignedCategories,
    assignedRegions,
    city,
    state,
    shopId,
    shopName,
    sellerId,
    provider_status: 'active',
    status: 'active',
    provider_rating: 0,
    customerRating: 0,
    completedServices: 0,
    totalEarnings: 0,
    earnings: 0,
    online: false,
    mustChangePassword: mustChange,
    isTemporaryPassword: mustChange,
    temporaryPassword: rawPassword,
    passwordHash: hashedPassword,
    hashedPassword: hashedPassword,
    tempPasswordUsedCount: 0,
    accountActivatedAt: now,
    createdAt: now,
    updatedAt: now,
  };

  await db.collection(SERVICE_WORKERS).insertOne(executorProfile);

  await writeActivity(SERVICE_ACTIVITY, {
    employeeId,
    action: 'worker_created',
    adminId,
    details: { fullName, email, createdBy: adminId },
  });

  return {
    employeeId,
    fullName,
    email,
    phone,
    skills,
    yearsOfExperience: experienceYears,
    assignedCategories,
    assignedRegions,
    temporaryPassword: rawPassword,
    mustChangePassword: mustChange,
    status: 'active',
    createdAt: now,
  };
}

async function forceLogoutDeliveryWorker(employeeId: string, adminId: string) {
  const workerCollection = getDb().collection(DELIVERY_WORKERS);
  const now = new Date().toISOString();

  await workerCollection.updateOne(
    { employeeId },
    {
      $set: {
        online: false,
        lastLogoutAt: now,
        updatedAt: now,
      },
    },
  );

  await writeActivity(DELIVERY_ACTIVITY, {
    employeeId,
    action: 'force_logout',
    adminId,
    details: { forcedAt: now },
  });

  return { employeeId, lastLogoutAt: now };
}

async function forceLogoutServiceWorker(employeeId: string, adminId: string) {
  const workerCollection = getDb().collection(SERVICE_WORKERS);
  const now = new Date().toISOString();

  await workerCollection.updateOne(
    { employeeId },
    {
      $set: {
        online: false,
        lastLogoutAt: now,
        updatedAt: now,
      },
    },
  );

  await writeActivity(SERVICE_ACTIVITY, {
    employeeId,
    action: 'force_logout',
    adminId,
    details: { forcedAt: now },
  });

  return { employeeId, lastLogoutAt: now };
}

async function createDeliveryAssignment(body: Record<string, unknown>, employeeIdOverride?: string) {
  const assignmentId = nextId('DLV-ASG', await getDb().collection(DELIVERY_ASSIGNMENTS).countDocuments({}));
  const now = new Date().toISOString();
  const employeeId = clean(employeeIdOverride || body.employeeId);

  if (employeeId) {
    const worker = await getDb().collection(DELIVERY_WORKERS).findOne({
      $or: [{ employeeId }, { delivery_id: employeeId }, { agentId: employeeId }],
    });
    if (worker) {
      const workerStatus = String(worker.delivery_status || worker.status || 'active').toLowerCase();
      if (['inactive', 'suspended', 'banned', 'blocked'].includes(workerStatus)) {
        throw new Error(`Cannot assign order: Delivery agent ${employeeId} is currently ${workerStatus}.`);
      }
    }
  }

  const document = {
    assignmentId,
    orderId: clean(body.orderId),
    employeeId,
    customerName: clean(body.customerName),
    customerPhone: clean(body.customerPhone),
    pickupAddress: clean(body.pickupAddress),
    deliveryAddress: clean(body.deliveryAddress),
    status: 'assigned',
    isCOD: Boolean(body.isCOD),
    codAmount: body.codAmount ? Number(body.codAmount) : undefined,
    deliveryZone: clean(body.deliveryZone || body.zone),
    priority: clean(body.priority || 'normal'),
    workloadNotes: clean(body.workloadNotes || ''),
    estimatedDeliveryTime: clean(body.estimatedDeliveryTime || ''),
    assignedAt: now,
    createdAt: now,
    updatedAt: now,
  };

  await getDb().collection(DELIVERY_ASSIGNMENTS).insertOne(document);
  await writeStatusLog(DELIVERY_ASSIGNMENT_LOGS, {
    assignmentLogId: nextId('DLV-ASG-LOG', await getDb().collection(DELIVERY_ASSIGNMENT_LOGS).countDocuments({})),
    assignmentId,
    employeeId: document.employeeId,
    previousStatus: 'pending',
    newStatus: 'assigned',
    action: 'assignment_created',
    reason: 'New assignment created by admin',
    performedBy: String(body.adminId || body.performedBy || 'admin'),
    createdAt: now,
  });
  await writeActivity(DELIVERY_ACTIVITY, { employeeId: document.employeeId, action: 'assignment_created', adminId: String(body.adminId || body.performedBy || 'admin'), details: document });
  await writeNotification(DELIVERY_NOTIFICATIONS, { employeeId: document.employeeId, title: 'New assignment received', body: `Order ${document.orderId} is ready.`, category: 'assignment', severity: 'info', meta: document });

  return document;
}

async function createServiceAssignment(body: Record<string, unknown>, employeeIdOverride?: string) {
  const assignmentId = nextId('SRV-ASG', await getDb().collection(SERVICE_ASSIGNMENTS).countDocuments({}));
  const now = new Date().toISOString();
  const employeeId = clean(employeeIdOverride || body.employeeId);

  if (employeeId) {
    const worker = await getDb().collection(SERVICE_WORKERS).findOne({
      $or: [{ employeeId }, { provider_id: employeeId }, { operatorId: employeeId }],
    });
    if (worker) {
      const workerStatus = String(worker.provider_status || worker.status || 'active').toLowerCase();
      if (['inactive', 'suspended', 'banned', 'blocked'].includes(workerStatus)) {
        throw new Error(`Cannot assign request: Service executor ${employeeId} is currently ${workerStatus}.`);
      }
    }
  }

  const document = {
    assignmentId,
    requestId: clean(body.requestId),
    employeeId,
    customerName: clean(body.customerName),
    customerPhone: clean(body.customerPhone),
    serviceLocation: clean(body.serviceLocation),
    serviceSummary: clean(body.serviceSummary),
    status: 'assigned',
    isPaid: Boolean(body.isPaid),
    serviceFee: body.serviceFee ? Number(body.serviceFee) : undefined,
    priority: clean(body.priority || 'normal'),
    assignedAt: now,
    createdAt: now,
    updatedAt: now,
  };

  await getDb().collection(SERVICE_ASSIGNMENTS).insertOne(document);
  await writeActivity(SERVICE_ACTIVITY, { employeeId: document.employeeId, action: 'assignment_created', adminId: String(body.adminId || body.performedBy || 'admin'), details: document });
  await writeNotification(SERVICE_NOTIFICATIONS, { employeeId: document.employeeId, title: 'New assignment received', body: `Service request ${document.requestId} is ready.`, category: 'assignment', severity: 'info', meta: document });

  return document;
}

async function updateServiceAssignment(assignmentId: string, body: Record<string, unknown>, status?: string, action = 'assignment_updated', newEmployeeId?: string) {
  const assignmentCollection = getDb().collection(SERVICE_ASSIGNMENTS);
  const assignment = await assignmentCollection.findOne({ assignmentId });

  if (!assignment) {
    throw new Error('Service assignment not found.');
  }

  const previousStatus = String(assignment.status || 'assigned');
  const previousEmployeeId = String(assignment.employeeId || '');
  const now = new Date().toISOString();
  const nextEmployeeId = clean(newEmployeeId || body.newEmployeeId || body.employeeId || body.targetEmployeeId || assignment.employeeId);
  const nextStatus = clean(status || body.status || body.newStatus || previousStatus) || previousStatus;

  await assignmentCollection.updateOne(
    { assignmentId },
    {
      $set: {
        ...(nextEmployeeId ? { employeeId: nextEmployeeId } : {}),
        status: nextStatus,
        priority: clean(body.priority || assignment.priority || 'normal'),
        updatedAt: now,
      },
    },
  );

  await writeActivity(SERVICE_ACTIVITY, {
    employeeId: nextEmployeeId || previousEmployeeId,
    action,
    adminId: String(body.adminId || body.performedBy || 'admin'),
    details: {
      assignmentId,
      previousStatus,
      newStatus: nextStatus,
      previousEmployeeId,
      nextEmployeeId,
      reason: clean(body.reason || body.notes || body.comment || 'Manual assignment update'),
    },
  });

  return {
    assignmentId,
    employeeId: nextEmployeeId,
    previousEmployeeId,
    previousStatus,
    status: nextStatus,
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

async function writeStatusLog(collectionName: string, payload: Record<string, unknown>) {
  await getDb().collection(collectionName).insertOne({
    ...payload,
    createdAt: new Date().toISOString(),
  });
}

async function updateDeliveryWorkerStatus(employeeId: string, status: string, body: Record<string, unknown>) {
  const workerCollection = getDb().collection(DELIVERY_WORKERS);
  const worker = await workerCollection.findOne({ employeeId });

  if (!worker) {
    throw new Error('Delivery agent not found.');
  }

  const previousStatus = String(worker.status || 'active');
  const adminId = String(body.adminId || body.performedBy || 'admin');
  const reason = clean(body.reason || body.statusReason || body.reviewNotes || body.notes || `Status changed to ${status}`);
  const notes = clean(body.notes || body.reviewNotes);
  const now = new Date().toISOString();

  await workerCollection.updateOne(
    { employeeId },
    {
      $set: {
        status,
        statusReason: reason,
        statusNotes: notes,
        previousStatus,
        statusChangedAt: now,
        suspendedBy: adminId,
        updatedAt: now,
      },
    },
  );

  await writeStatusLog(DELIVERY_AGENT_STATUS_LOGS, {
    statusLogId: nextId('DLV-STS', await getDb().collection(DELIVERY_AGENT_STATUS_LOGS).countDocuments({})),
    employeeId,
    delivery_id: employeeId,
    previousStatus,
    newStatus: status,
    reason,
    performedBy: adminId,
  });

  if (['suspended', 'blocked', 'unavailable'].includes(status)) {
    await writeStatusLog(DELIVERY_AGENT_SUSPENSIONS, {
      suspensionId: nextId('DLV-SUS', await getDb().collection(DELIVERY_AGENT_SUSPENSIONS).countDocuments({})),
      employeeId,
      previousStatus,
      currentStatus: status,
      reason,
      notes,
      performedBy: adminId,
      suspendedAt: now,
      statusChangedAt: now,
    });
  }

  await writeActivity(DELIVERY_ACTIVITY, {
    employeeId,
    action: 'worker_status_changed',
    adminId,
    details: { previousStatus, status, reason, notes },
  });

  return {
    employeeId,
    previousStatus,
    status,
    reason,
    notes,
    statusChangedAt: now,
  };
}

async function updateDeliveryAssignmentStatus(assignmentId: string, body: Record<string, unknown>, status: string, action: string) {
  const assignmentCollection = getDb().collection(DELIVERY_ASSIGNMENTS);
  const assignment = await assignmentCollection.findOne({ assignmentId });

  if (!assignment) {
    throw new Error('Delivery assignment not found.');
  }

  const previousStatus = String(assignment.status || 'assigned');
  const adminId = String(body.adminId || body.performedBy || 'admin');
  const reason = clean(body.reason || body.notes || body.comment || `Assignment ${action}`);
  const now = new Date().toISOString();

  await assignmentCollection.updateOne(
    { assignmentId },
    {
      $set: {
        status,
        updatedAt: now,
        ...(status === 'failed' ? { failedAt: now, failureReason: reason } : {}),
        ...(status === 'cancelled' ? { cancelledAt: now, cancelledReason: reason } : {}),
      },
    },
  );

  await writeStatusLog(DELIVERY_ASSIGNMENT_LOGS, {
    assignmentLogId: nextId('DLV-ASG-LOG', await getDb().collection(DELIVERY_ASSIGNMENT_LOGS).countDocuments({})),
    assignmentId,
    employeeId: String(assignment.employeeId || ''),
    previousStatus,
    newStatus: status,
    action,
    reason,
    performedBy: adminId,
    createdAt: now,
  });

  await writeActivity(DELIVERY_ACTIVITY, {
    employeeId: String(assignment.employeeId || ''),
    action,
    adminId,
    details: { assignmentId, previousStatus, newStatus: status, reason },
  });

  return {
    assignmentId,
    employeeId: String(assignment.employeeId || ''),
    previousStatus,
    status,
    reason,
  };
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
    shopId: clean(body.shopId),
    shopName: clean(body.shopName),
    sellerId: clean(body.sellerId),
    address: clean(body.address),
    city: clean(body.city),
    state: clean(body.state),
    country: clean(body.country),
    address_pin_code: clean(body.address_pin_code),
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
  const targetAppId = clean(profilePayload.applicationId || profilePayload.applicationNumber || body.applicationId || '');
  const application = await getDb().collection(collectionName).findOne({
    $or: [{ applicationId: targetAppId }, { applicationNumber: targetAppId }]
  });
  if (!application) {
    throw new Error('Application not found.');
  }

  const employeeId = await generateUniqueWorkerId(rolePrefix, prismaModel);
  const tempPassword = String(body.password || body.tempPassword || 'openedtrade@123');
  const hashedPassword = hashPassword(tempPassword);
  const agentUuid = crypto.randomUUID();

  // 1. Authoritative provisioning in Delivery Neon (SSOT)
  if (prismaModel === 'deliveryAgent') {
    const agentEmail = String(application.delivery_email || application.email || '').toLowerCase().trim();
    const existingAgent = agentEmail
      ? await (prisma as any).deliveryAgent.findFirst({ where: { OR: [{ email: agentEmail }, { delivery_email: agentEmail }] } })
      : null;

    if (existingAgent) {
      await (prisma as any).deliveryAgent.update({
        where: { id: existingAgent.id },
        data: {
          delivery_id: existingAgent.delivery_id || employeeId,
          delivery_full_name: application.delivery_full_name || application.fullName,
          name: application.delivery_full_name || application.fullName,
          delivery_phone_number: application.delivery_phone_number || application.phone,
          phone: application.delivery_phone_number || application.phone,
          delivery_password_hash: hashedPassword,
          passwordHash: hashedPassword,
          delivery_status: 'active',
          status: 'active',
        },
      });
    } else {
      await (prisma as any).deliveryAgent.create({
        data: {
          id: agentUuid,
          agentId: employeeId,
          delivery_id: employeeId,
          delivery_full_name: application.delivery_full_name || application.fullName,
          name: application.delivery_full_name || application.fullName,
          delivery_email: agentEmail,
          email: agentEmail,
          delivery_phone_number: application.delivery_phone_number || application.phone,
          phone: application.delivery_phone_number || application.phone,
          delivery_password_hash: hashedPassword,
          passwordHash: hashedPassword,
          delivery_status: 'active',
          status: 'active',
        },
      });
    }
  } else {
    const providerEmail = String(application.provider_email || application.email || '').toLowerCase().trim();
    const existingOperator = providerEmail
      ? await (prisma as any).serviceOperator.findFirst({ where: { OR: [{ email: providerEmail }, { provider_email: providerEmail }] } })
      : null;

    if (existingOperator) {
      await (prisma as any).serviceOperator.update({
        where: { id: existingOperator.id },
        data: {
          provider_id: existingOperator.provider_id || employeeId,
          provider_name: application.provider_name || application.fullName,
          name: application.provider_name || application.fullName,
          provider_phone_number: application.provider_phone_number || application.phone,
          phone: application.provider_phone_number || application.phone,
          passwordHash: hashedPassword,
          provider_status: 'active',
          status: 'active',
        },
      });
    } else {
      await (prisma as any).serviceOperator.create({
        data: {
          id: agentUuid,
          provider_id: employeeId,
          operatorId: employeeId,
          provider_name: application.provider_name || application.fullName,
          name: application.provider_name || application.fullName,
          provider_email: providerEmail,
          email: providerEmail,
          provider_phone_number: application.provider_phone_number || application.phone,
          phone: application.provider_phone_number || application.phone,
          passwordHash: hashedPassword,
          provider_status: 'active',
          status: 'active',
        },
      });
    }
  }

  const now = new Date().toISOString();
  const regions = normalizeList(body.assignedRegions || body.assignedZones);
  const categories = normalizeList(body.assignedCategories || body.serviceCategories);
  const isDelivery = prismaModel === 'deliveryAgent';
  const resolvedVehicleType = (application.delivery_vehicle_type || application.draft?.delivery_vehicle_type) ?? null;
  const resolvedVehicleNumber = (application.delivery_vehicle_number || application.draft?.delivery_vehicle_number) ?? null;

  // 2. Operational profile in Workforce Mongo (credentials excluded)
  await upsertWorkerProfile(workerCollectionName, employeeId, {
    ...(isDelivery
      ? {
        delivery_id: employeeId,
        delivery_full_name: application.delivery_full_name || application.fullName,
        delivery_email: application.delivery_email || application.email,
        delivery_phone_number: application.delivery_phone_number || application.phone,
        delivery_vehicle_type: resolvedVehicleType,
        delivery_vehicle_number: resolvedVehicleNumber,
        delivery_status: 'active',
        delivery_rating: 0,
      }
      : {
        provider_id: employeeId,
        provider_name: application.provider_name || application.fullName,
        provider_email: application.provider_email || application.email,
        provider_phone_number: application.provider_phone_number || application.phone,
        provider_status: 'active',
        provider_rating: 0,
      }),
    employeeId,
    fullName: application.delivery_full_name || application.provider_name || application.fullName,
    email: application.delivery_email || application.provider_email || application.email,
    phone: application.delivery_phone_number || application.provider_phone_number || application.phone,
    shopId: clean(application.shopId || application.draft?.shopId || body.shopId),
    shopName: clean(application.shopName || application.draft?.shopName || body.shopName),
    sellerId: clean(application.sellerId || application.draft?.sellerId || body.sellerId),
    city: application.city,
    state: application.state,
    status: 'active',
    accountActivatedAt: now,
    lastLoginAt: null,
    online: false,
    mustChangePassword: true,
    isTemporaryPassword: true,
    tempPasswordUsedCount: 0,
    assignedRegions: regions,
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
      delivery_status: 'approved',
      employeeId,
      activatedAt: now,
      temporaryPassword: tempPassword,
      mustChangePassword: true,
      isTemporaryPassword: true,
      tempPasswordUsedCount: 0,
      reviewNotes: String(body.reviewNotes || body.notes || ''),
      verificationChecklist: body.verificationChecklist || null,
      trustScore: Number(body.trustScore ?? 100),
      compensationRate: body.compensationRate || null,
      verifiedBy: clean(body.sellerId || body.adminId || 'seller'),
      updatedAt: now,
    },
  });

  await writeActivity(rolePrefix === 'DLV' ? DELIVERY_ACTIVITY : SERVICE_ACTIVITY, {
    applicationId: application.applicationId,
    employeeId,
    action: 'application_approved',
    adminId: String(body.adminId || body.sellerId || 'admin'),
    details: { assignedRegions: regions, serviceCategories: categories, compensationRate: body.compensationRate },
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

  const isResubmission = Boolean(body.isResubmission || body.resubmissionRequiredFor || body.status === 'resubmission_required');
  const resubmissionRequiredFor = normalizeList(body.resubmissionRequiredFor || body.defectiveDocuments);
  const nextStatus = isResubmission ? 'resubmission_required' : 'rejected';
  const reason = clean(body.reason || body.rejectionReason || body.reviewNotes || (isResubmission ? 'Resubmission requested by shop owner' : 'Application rejected'));
  const reviewerId = clean(body.sellerId || body.adminId || 'seller');
  const now = new Date().toISOString();

  await collection.updateOne({ applicationId }, {
    $set: {
      status: nextStatus,
      delivery_status: nextStatus,
      rejectionReason: reason,
      resubmissionRequiredFor,
      reviewNotes: clean(body.reviewNotes || reason),
      reviewedBy: reviewerId,
      verifiedBy: reviewerId,
      updatedAt: now,
    },
  });

  return { applicationId, status: nextStatus, reason, resubmissionRequiredFor };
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

router.get(['/delivery/applications', '/delivery/applications/pending'], async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.max(1, Number(req.query.limit || 20));
    const city = clean(req.query.city);
    const delivery_vehicle_type = clean(req.query.delivery_vehicle_type);
    const shopId = clean(req.query.shopId);
    const status = clean(req.query.status).toLowerCase();
    const q = clean(req.query.q);

    const filter: Record<string, unknown> = {};

    if (status && status !== 'all') {
      filter.$or = [
        { delivery_status: status },
        { status: status },
      ];
    } else if (req.path.includes('/pending') && !status) {
      filter.$or = [
        { delivery_status: { $in: ['pending', 'under_review', 'resubmission_required'] } },
        { status: { $in: ['pending', 'under_review', 'resubmission_required'] } },
      ];
    }

    if (q) {
      const qRegex = new RegExp(q, 'i');
      filter.$and = [
        ...(Array.isArray(filter.$and) ? filter.$and : []),
        {
          $or: [
            { fullName: qRegex },
            { delivery_full_name: qRegex },
            { email: qRegex },
            { delivery_email: qRegex },
            { phone: qRegex },
            { delivery_phone_number: qRegex },
            { applicationId: qRegex },
          ],
        },
      ];
    }

    if (city) filter.city = new RegExp(city, 'i');
    if (delivery_vehicle_type) {
      filter.$and = [
        ...(Array.isArray(filter.$and) ? filter.$and : []),
        {
          $or: [
            { delivery_vehicle_type: new RegExp(delivery_vehicle_type, 'i') },
            { 'draft.delivery_vehicle_type': new RegExp(delivery_vehicle_type, 'i') },
          ],
        },
      ];
    }
    if (shopId) {
      filter.$and = [
        ...(Array.isArray(filter.$and) ? filter.$and : []),
        {
          $or: [
            { shopId },
            { 'draft.shopId': shopId },
          ],
        },
      ];
    }

    const collection = getDb().collection(DELIVERY_APPLICATIONS);
    const total = await collection.countDocuments(filter);
    const applications = await collection.find(filter).sort({ submittedAt: -1 }).skip((page - 1) * limit).limit(limit).toArray();
    res.json(toSuccess('Delivery applications fetched.', { applications: applications.map(publicApplication), total, page, pages: Math.max(1, Math.ceil(total / limit)) }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch delivery applications.', data: null, error: String(error) });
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

const handleApproveDeliveryApp = async (req: any, res: any) => {
  try {
    const result = await approveApplication(DELIVERY_APPLICATIONS, DELIVERY_WORKERS, 'deliveryAgent', 'DLV', { ...req.body, applicationId: req.params.applicationId }, req.body);
    res.json(toSuccess('Delivery application approved.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to approve delivery application.', data: null, error: String(error) });
  }
};

const handleRejectDeliveryApp = async (req: any, res: any) => {
  try {
    const result = await rejectApplication(DELIVERY_APPLICATIONS, { ...req.body, applicationId: req.params.applicationId, isResubmission: false });
    await writeActivity(DELIVERY_ACTIVITY, {
      applicationId: req.params.applicationId,
      action: 'application_rejected',
      adminId: String(req.body.adminId || req.body.sellerId || 'seller'),
      details: { reason: result.reason },
    });
    res.json(toSuccess('Delivery application rejected.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to reject delivery application.', data: null, error: String(error) });
  }
};

router.patch('/delivery/applications/:applicationId/approve', handleApproveDeliveryApp);
router.post('/delivery/applications/:applicationId/approve', handleApproveDeliveryApp);
router.patch('/delivery/applications/:applicationId/reject', handleRejectDeliveryApp);
router.post('/delivery/applications/:applicationId/reject', handleRejectDeliveryApp);

router.patch('/delivery/applications/:applicationId/resubmission', async (req, res) => {
  try {
    const result = await rejectApplication(DELIVERY_APPLICATIONS, { ...req.body, applicationId: req.params.applicationId, isResubmission: true });
    await writeActivity(DELIVERY_ACTIVITY, {
      applicationId: req.params.applicationId,
      action: 'application_resubmission_requested',
      adminId: String(req.body.adminId || req.body.sellerId || 'seller'),
      details: { reason: result.reason, resubmissionRequiredFor: result.resubmissionRequiredFor },
    });
    res.json(toSuccess('Delivery application resubmission requested.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to request resubmission.', data: null, error: String(error) });
  }
});

router.get('/service-applications', async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.max(1, Number(req.query.limit || 20));
    const q = clean(req.query.q);
    const shopId = clean(req.query.shopId);
    const status = clean(req.query.status).toLowerCase();
    const filter: Record<string, unknown> = {};

    if (status && status !== 'all') {
      filter.$or = [
        { provider_status: status },
        { status: status },
      ];
    } else if (!status) {
      filter.$or = [
        { provider_status: { $in: ['pending', 'under_review', 'resubmission_required'] } },
        { status: { $in: ['pending', 'under_review', 'resubmission_required'] } },
      ];
    }

    if (q) {
      const qRegex = new RegExp(q, 'i');
      filter.$and = [
        ...(Array.isArray(filter.$and) ? filter.$and : []),
        {
          $or: [
            { fullName: qRegex },
            { provider_name: qRegex },
            { email: qRegex },
            { provider_email: qRegex },
            { phone: qRegex },
            { provider_phone_number: qRegex },
            { applicationId: qRegex },
          ],
        },
      ];
    }
    if (shopId) {
      filter.$and = [
        ...(Array.isArray(filter.$and) ? filter.$and : []),
        {
          $or: [
            { shopId },
            { 'draft.shopId': shopId },
          ],
        },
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

const handleApproveServiceApp = async (req: any, res: any) => {
  try {
    const result = await approveApplication(SERVICE_APPLICATIONS, SERVICE_WORKERS, 'serviceOperator', 'EXE', { ...req.body, applicationId: req.params.applicationId }, req.body);
    res.json(toSuccess('Service application approved.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to approve service application.', data: null, error: String(error) });
  }
};

const handleRejectServiceApp = async (req: any, res: any) => {
  try {
    const result = await rejectApplication(SERVICE_APPLICATIONS, { ...req.body, applicationId: req.params.applicationId, isResubmission: false });
    await writeActivity(SERVICE_ACTIVITY, {
      applicationId: req.params.applicationId,
      action: 'application_rejected',
      adminId: String(req.body.adminId || req.body.sellerId || 'seller'),
      details: { reason: result.reason },
    });
    res.json(toSuccess('Service application rejected.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to reject service application.', data: null, error: String(error) });
  }
};

router.patch('/service-applications/:applicationId/approve', handleApproveServiceApp);
router.post('/service-applications/:applicationId/approve', handleApproveServiceApp);
router.patch('/service-applications/:applicationId/reject', handleRejectServiceApp);
router.post('/service-applications/:applicationId/reject', handleRejectServiceApp);

router.patch('/service-applications/:applicationId/resubmission', async (req, res) => {
  try {
    const result = await rejectApplication(SERVICE_APPLICATIONS, { ...req.body, applicationId: req.params.applicationId, isResubmission: true });
    await writeActivity(SERVICE_ACTIVITY, {
      applicationId: req.params.applicationId,
      action: 'application_resubmission_requested',
      adminId: String(req.body.adminId || req.body.sellerId || 'seller'),
      details: { reason: result.reason, resubmissionRequiredFor: result.resubmissionRequiredFor },
    });
    res.json(toSuccess('Service application resubmission requested.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to request resubmission.', data: null, error: String(error) });
  }
});

router.get('/delivery/agents', async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.max(1, Number(req.query.limit || 20));
    const q = clean(req.query.q);
    const status = clean(req.query.status);
    const region = clean(req.query.region);
    const shopId = clean(req.query.shopId);
    const profiles = await getDb().collection(DELIVERY_WORKERS).find({}).toArray();
    const workers = profiles.map((profile: any) => deliveryWorker(profile, profile));
    const filtered = workers.filter((worker: any) => {
      if (shopId && worker.shopId && worker.shopId !== shopId) return false;
      if (status && worker.status !== status) return false;
      if (region && !worker.assignedRegions.some((value: any) => value.toLowerCase() === region.toLowerCase())) return false;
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
    const result = await updateDeliveryWorkerProfile(req.params.employeeId, req.body as Record<string, unknown>);
    res.json(toSuccess('Delivery agent updated.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update delivery agent.', data: null, error: String(error) });
  }
});

router.patch('/delivery/agents/:employeeId/status', async (req, res) => {
  try {
    const result = await updateDeliveryWorkerProfile(req.params.employeeId, req.body as Record<string, unknown>, clean(req.body.status || req.body.newStatus || req.body.action));
    res.json(toSuccess('Delivery agent status updated.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update delivery agent status.', data: null, error: String(error) });
  }
});

router.post('/delivery/agents/:employeeId/reset-password', async (req, res) => {
  try {
    const newPassword = String(req.body.newPassword || req.body.password || '');
    if (!newPassword || newPassword.length < 8) {
      return res.status(400).json({ success: false, message: 'newPassword is required.', data: null, error: null });
    }

    const result = await resetDeliveryWorkerPassword(req.params.employeeId, newPassword, String(req.body.adminId || req.body.performedBy || 'admin'));
    res.json(toSuccess('Delivery agent password reset.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to reset delivery agent password.', data: null, error: String(error) });
  }
});

router.post('/delivery/agents/:employeeId/assignments', async (req, res) => {
  try {
    const document = await createDeliveryAssignment(req.body as Record<string, unknown>, req.params.employeeId);
    res.status(201).json(toSuccess('Delivery assignment created.', document));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to create delivery assignment.', data: null, error: String(error) });
  }
});

router.post('/delivery/agents/:employeeId/force-logout', async (req, res) => {
  try {
    const result = await forceLogoutDeliveryWorker(req.params.employeeId, String(req.body.adminId || req.body.performedBy || 'admin'));
    res.json(toSuccess('Delivery agent force logged out.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to force logout delivery agent.', data: null, error: String(error) });
  }
});

router.post('/delivery/agents', async (req, res) => {
  try {
    const adminId = String(req.body.adminId || req.body.performedBy || req.body.sellerId || 'seller');
    const result = await createDeliveryAgentDirect(req.body as Record<string, unknown>, adminId);
    res.status(201).json(toSuccess('Delivery agent created successfully.', result));
  } catch (error: any) {
    res.status(400).json({ success: false, message: error?.message || 'Failed to create delivery agent.', data: null, error: String(error) });
  }
});

router.delete('/delivery/agents/:employeeId', async (req, res) => {
  try {
    const adminId = String(req.body?.adminId || req.body?.performedBy || req.query.adminId || 'seller');
    const result = await deleteDeliveryWorkerPermanent(req.params.employeeId, adminId);
    res.json(toSuccess('Delivery agent and all associated data permanently deleted from database.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to delete delivery agent.', data: null, error: String(error) });
  }
});

router.patch('/delivery/agents/:employeeId/suspend', async (req, res) => {
  try {
    const result = await updateDeliveryWorkerStatus(req.params.employeeId, 'suspended', req.body as Record<string, unknown>);
    res.json(toSuccess('Delivery agent suspended.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to suspend delivery agent.', data: null, error: String(error) });
  }
});

router.patch('/delivery/agents/:employeeId/reactivate', async (req, res) => {
  try {
    const result = await updateDeliveryWorkerStatus(req.params.employeeId, 'active', req.body as Record<string, unknown>);
    res.json(toSuccess('Delivery agent reactivated.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to reactivate delivery agent.', data: null, error: String(error) });
  }
});

router.patch('/delivery/agents/:employeeId/block', async (req, res) => {
  try {
    const result = await updateDeliveryWorkerStatus(req.params.employeeId, 'blocked', req.body as Record<string, unknown>);
    res.json(toSuccess('Delivery agent blocked.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to block delivery agent.', data: null, error: String(error) });
  }
});

router.get('/service/executors', async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.max(1, Number(req.query.limit || 20));
    const q = clean(req.query.q);
    const status = clean(req.query.status);
    const category = clean(req.query.category);
    const shopId = clean(req.query.shopId);
    const profiles = await getDb().collection(SERVICE_WORKERS).find({}).toArray();
    const workers = profiles.map((profile: any) => serviceWorker(profile, profile));
    const filtered = workers.filter((worker: any) => {
      if (shopId && worker.shopId && worker.shopId !== shopId) return false;
      if (status && worker.status !== status) return false;
      if (category && !worker.serviceCategories.some((value: any) => value.toLowerCase() === category.toLowerCase())) return false;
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
    const result = await updateServiceWorkerProfile(req.params.employeeId, req.body as Record<string, unknown>);
    res.json(toSuccess('Service executor updated.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update service executor.', data: null, error: String(error) });
  }
});

router.patch('/service/executors/:employeeId/status', async (req, res) => {
  try {
    const result = await updateServiceWorkerProfile(req.params.employeeId, req.body as Record<string, unknown>, clean(req.body.status || req.body.newStatus || req.body.action));
    res.json(toSuccess('Service executor status updated.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update service executor status.', data: null, error: String(error) });
  }
});

router.post('/service/executors/:employeeId/reset-password', async (req, res) => {
  try {
    const newPassword = String(req.body.newPassword || req.body.password || '');
    if (!newPassword || newPassword.length < 8) {
      return res.status(400).json({ success: false, message: 'newPassword is required.', data: null, error: null });
    }

    const result = await resetServiceWorkerPassword(req.params.employeeId, newPassword, String(req.body.adminId || req.body.performedBy || 'admin'));
    res.json(toSuccess('Service executor password reset.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to reset service executor password.', data: null, error: String(error) });
  }
});

router.post('/service/executors/:employeeId/assignments', async (req, res) => {
  try {
    const document = await createServiceAssignment(req.body as Record<string, unknown>, req.params.employeeId);
    res.status(201).json(toSuccess('Service assignment created.', document));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to create service assignment.', data: null, error: String(error) });
  }
});

router.post('/service/executors/:employeeId/force-logout', async (req, res) => {
  try {
    const result = await forceLogoutServiceWorker(req.params.employeeId, String(req.body.adminId || req.body.performedBy || 'admin'));
    res.json(toSuccess('Service executor force logged out.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to force logout service executor.', data: null, error: String(error) });
  }
});

router.post('/service/executors', async (req, res) => {
  try {
    const adminId = String(req.body.adminId || req.body.performedBy || req.body.sellerId || 'seller');
    const result = await createServiceExecutorDirect(req.body as Record<string, unknown>, adminId);
    res.status(201).json(toSuccess('Service executor created successfully.', result));
  } catch (error: any) {
    res.status(400).json({ success: false, message: error?.message || 'Failed to create service executor.', data: null, error: String(error) });
  }
});

router.delete('/service/executors/:employeeId', async (req, res) => {
  try {
    const adminId = String(req.body?.adminId || req.body?.performedBy || req.query.adminId || 'seller');
    const result = await deleteServiceWorkerPermanent(req.params.employeeId, adminId);
    res.json(toSuccess('Service executor and all associated data permanently deleted from database.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to delete service executor.', data: null, error: String(error) });
  }
});

router.post('/delivery/assignments', async (req, res) => {
  try {
    const document = await createDeliveryAssignment(req.body as Record<string, unknown>);
    res.json(toSuccess('Delivery assigned successfully.', document));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to create delivery assignment.', data: null, error: String(error) });
  }
});

router.post('/delivery/agents/:employeeId/assignments', async (req, res) => {
  try {
    const document = await createDeliveryAssignment(req.body as Record<string, unknown>, req.params.employeeId);
    res.status(201).json(toSuccess('Delivery assignment created.', document));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to create delivery assignment.', data: null, error: String(error) });
  }
});

router.post('/service/assignments', async (req, res) => {
  try {
    const document = await createServiceAssignment(req.body as Record<string, unknown>);
    res.json(toSuccess('Service assigned successfully.', document));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to create service assignment.', data: null, error: String(error) });
  }
});

router.post('/service/executors/:employeeId/assignments', async (req, res) => {
  try {
    const document = await createServiceAssignment(req.body as Record<string, unknown>, req.params.employeeId);
    res.status(201).json(toSuccess('Service assignment created.', document));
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
    const q = clean(req.query.q);
    const shopId = clean(req.query.shopId);
    const filter: Record<string, unknown> = {};
    if (employeeId) filter.employeeId = employeeId;
    if (status) filter.status = status;
    if (shopId) {
      filter.$or = [{ shopId }, { shop_id: shopId }];
    }
    if (q) {
      const qCondition = [
        { assignmentId: new RegExp(q, 'i') },
        { orderId: new RegExp(q, 'i') },
        { employeeId: new RegExp(q, 'i') },
        { customerName: new RegExp(q, 'i') },
        { customerPhone: new RegExp(q, 'i') },
      ];
      if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, { $or: qCondition }];
        delete filter.$or;
      } else {
        filter.$or = qCondition;
      }
    }
    const collection = getDb().collection(DELIVERY_ASSIGNMENTS);
    const total = await collection.countDocuments(filter);
    const assignments = await collection.find(filter).sort({ assignedAt: -1 }).skip((page - 1) * limit).limit(limit).toArray();
    res.json(toSuccess('Delivery assignments fetched.', { assignments, total, page, pages: Math.max(1, Math.ceil(total / limit)) }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load delivery assignments.', data: null, error: String(error) });
  }
});

router.get('/delivery/assignments/:assignmentId', async (req, res) => {
  try {
    const assignment = await getDb().collection(DELIVERY_ASSIGNMENTS).findOne({ assignmentId: req.params.assignmentId });
    if (!assignment) {
      return response404(res, 'Delivery assignment not found.');
    }

    const logs = await getDb()
      .collection(DELIVERY_ASSIGNMENT_LOGS)
      .find({ assignmentId: req.params.assignmentId })
      .sort({ createdAt: -1 })
      .limit(50)
      .toArray();

    res.json(toSuccess('Delivery assignment fetched.', { assignment, logs }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load delivery assignment.', data: null, error: String(error) });
  }
});

router.patch('/delivery/assignments/:assignmentId/reassign', async (req, res) => {
  try {
    const newEmployeeId = clean(req.body.newEmployeeId || req.body.employeeId || req.body.targetEmployeeId);
    if (!newEmployeeId) {
      return res.status(400).json({ success: false, message: 'newEmployeeId is required.', data: null, error: null });
    }

    const assignmentCollection = getDb().collection(DELIVERY_ASSIGNMENTS);
    const assignment = await assignmentCollection.findOne({ assignmentId: req.params.assignmentId });
    if (!assignment) {
      return response404(res, 'Delivery assignment not found.');
    }

    const targetWorker = await getDb().collection(DELIVERY_WORKERS).findOne({ employeeId: newEmployeeId });
    if (!targetWorker) {
      return response404(res, 'Target delivery agent not found.');
    }

    const adminId = String(req.body.adminId || req.body.performedBy || 'admin');
    const reason = clean(req.body.reason || req.body.notes || 'Manual reassignment');
    const now = new Date().toISOString();

    await assignmentCollection.updateOne(
      { assignmentId: req.params.assignmentId },
      {
        $set: {
          employeeId: newEmployeeId,
          status: 'assigned',
          reassignedFromEmployeeId: String(assignment.employeeId || ''),
          reassignedAt: now,
          updatedAt: now,
        },
      },
    );

    await writeStatusLog(DELIVERY_ASSIGNMENT_LOGS, {
      assignmentLogId: nextId('DLV-ASG-LOG', await getDb().collection(DELIVERY_ASSIGNMENT_LOGS).countDocuments({})),
      assignmentId: req.params.assignmentId,
      employeeId: newEmployeeId,
      previousEmployeeId: String(assignment.employeeId || ''),
      previousStatus: String(assignment.status || 'assigned'),
      newStatus: 'assigned',
      action: 'assignment_reassigned',
      reason,
      performedBy: adminId,
      createdAt: now,
    });

    await writeActivity(DELIVERY_ACTIVITY, {
      employeeId: newEmployeeId,
      action: 'assignment_reassigned',
      adminId,
      details: { assignmentId: req.params.assignmentId, previousEmployeeId: String(assignment.employeeId || ''), reason },
    });

    await writeNotification(DELIVERY_NOTIFICATIONS, {
      employeeId: newEmployeeId,
      title: 'Delivery reassigned',
      body: `Order ${String(assignment.orderId || '')} was reassigned to you.`,
      category: 'assignment',
      severity: 'info',
      meta: { assignmentId: req.params.assignmentId, previousEmployeeId: String(assignment.employeeId || '') },
    });

    res.json(toSuccess('Delivery assignment reassigned.', {
      assignmentId: req.params.assignmentId,
      previousEmployeeId: String(assignment.employeeId || ''),
      employeeId: newEmployeeId,
      status: 'assigned',
    }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to reassign delivery.', data: null, error: String(error) });
  }
});

router.patch('/delivery/assignments/:assignmentId/status', async (req, res) => {
  try {
    const status = clean(req.body.status || req.body.newStatus || req.body.action);
    if (!status) {
      return res.status(400).json({ success: false, message: 'status is required.', data: null, error: null });
    }

    const result = await updateDeliveryAssignmentStatus(req.params.assignmentId, req.body as Record<string, unknown>, status, 'assignment_status_updated');
    res.json(toSuccess('Delivery assignment status updated.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update assignment status.', data: null, error: String(error) });
  }
});

router.delete('/delivery/assignments/:assignmentId', async (req, res) => {
  try {
    const result = await updateDeliveryAssignmentStatus(req.params.assignmentId, req.body as Record<string, unknown>, 'cancelled', 'assignment_deleted');
    res.json(toSuccess('Delivery assignment removed.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to remove delivery assignment.', data: null, error: String(error) });
  }
});

router.get('/delivery/deliveries/active', async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.max(1, Number(req.query.limit || 25));
    const employeeId = clean(req.query.employeeId);
    const status = clean(req.query.status);
    const q = clean(req.query.q);
    const collection = getDb().collection(DELIVERY_ASSIGNMENTS);
    const filter: Record<string, unknown> = { status: { $in: ['assigned', 'accepted', 'picked_up', 'in_transit', 'near_destination', 'delayed', 'delivered', 'failed'] } };
    if (employeeId) filter.employeeId = employeeId;
    if (status) {
      filter.status = status;
    }
    if (q) {
      filter.$or = [
        { assignmentId: new RegExp(q, 'i') },
        { orderId: new RegExp(q, 'i') },
        { employeeId: new RegExp(q, 'i') },
        { customerName: new RegExp(q, 'i') },
        { customerPhone: new RegExp(q, 'i') },
        { pickupAddress: new RegExp(q, 'i') },
        { deliveryAddress: new RegExp(q, 'i') },
      ];
    }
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
    const shopId = clean(req.query.shopId);
    const filter: Record<string, unknown> = {};
    if (employeeId) filter.employeeId = employeeId;
    if (status) filter.status = status;
    if (shopId) {
      filter.$or = [{ shopId }, { shop_id: shopId }];
    }
    const collection = getDb().collection(SERVICE_ASSIGNMENTS);
    const total = await collection.countDocuments(filter);
    const assignments = await collection.find(filter).sort({ assignedAt: -1 }).skip((page - 1) * limit).limit(limit).toArray();
    res.json(toSuccess('Service assignments fetched.', { assignments, total, page, pages: Math.max(1, Math.ceil(total / limit)) }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load service assignments.', data: null, error: String(error) });
  }
});

router.get('/service/assignments/:assignmentId', async (req, res) => {
  try {
    const assignment = await getDb().collection(SERVICE_ASSIGNMENTS).findOne({ assignmentId: req.params.assignmentId });
    if (!assignment) {
      return response404(res, 'Service assignment not found.');
    }

    res.json(toSuccess('Service assignment fetched.', { assignment }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load service assignment.', data: null, error: String(error) });
  }
});

router.patch('/service/assignments/:assignmentId/reassign', async (req, res) => {
  try {
    const result = await updateServiceAssignment(req.params.assignmentId, req.body as Record<string, unknown>, 'assigned', 'assignment_reassigned');
    res.json(toSuccess('Service assignment reassigned.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to reassign service assignment.', data: null, error: String(error) });
  }
});

router.patch('/service/assignments/:assignmentId/status', async (req, res) => {
  try {
    const result = await updateServiceAssignment(req.params.assignmentId, req.body as Record<string, unknown>, clean(req.body.status || req.body.newStatus || req.body.action), 'assignment_status_updated');
    res.json(toSuccess('Service assignment status updated.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update service assignment status.', data: null, error: String(error) });
  }
});

router.delete('/service/assignments/:assignmentId', async (req, res) => {
  try {
    const result = await updateServiceAssignment(req.params.assignmentId, req.body as Record<string, unknown>, 'cancelled', 'assignment_deleted');
    res.json(toSuccess('Service assignment removed.', result));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to remove service assignment.', data: null, error: String(error) });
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
    const employeeId = clean(req.query.employeeId);
    const activityType = clean(req.query.activityType || req.query.action);
    const q = clean(req.query.q);
    const filter: Record<string, unknown> = {};

    if (employeeId) {
      filter.employeeId = employeeId;
    }

    if (activityType) {
      filter.action = activityType;
    }

    if (q) {
      filter.$or = [
        { action: new RegExp(q, 'i') },
        { employeeId: new RegExp(q, 'i') },
        { adminId: new RegExp(q, 'i') },
        { 'details.reason': new RegExp(q, 'i') },
        { 'details.status': new RegExp(q, 'i') },
        { 'details.assignmentId': new RegExp(q, 'i') },
      ];
    }

    const total = await getDb().collection(DELIVERY_ACTIVITY).countDocuments(filter);
    const logs = await getDb().collection(DELIVERY_ACTIVITY).find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).toArray();
    res.json(toSuccess('Delivery activity fetched.', { logs, total, page, pages: Math.max(1, Math.ceil(total / limit)) }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load delivery activity.', data: null, error: String(error) });
  }
});

router.get('/service/activity-monitoring', async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.max(1, Number(req.query.limit || 25));
    const employeeId = clean(req.query.employeeId);
    const activityType = clean(req.query.activityType || req.query.action);
    const q = clean(req.query.q);
    const filter: Record<string, unknown> = {};

    if (employeeId) {
      filter.employeeId = employeeId;
    }

    if (activityType) {
      filter.action = activityType;
    }

    if (q) {
      filter.$or = [
        { action: new RegExp(q, 'i') },
        { employeeId: new RegExp(q, 'i') },
        { adminId: new RegExp(q, 'i') },
        { 'details.reason': new RegExp(q, 'i') },
        { 'details.status': new RegExp(q, 'i') },
        { 'details.assignmentId': new RegExp(q, 'i') },
      ];
    }

    const total = await getDb().collection(SERVICE_ACTIVITY).countDocuments(filter);
    const logs = await getDb().collection(SERVICE_ACTIVITY).find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).toArray();
    res.json(toSuccess('Service activity fetched.', { logs, total, page, pages: Math.max(1, Math.ceil(total / limit)) }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load service activity.', data: null, error: String(error) });
  }
});

router.get('/delivery/analytics', async (req, res) => {
  try {
    const shopId = clean(req.query.shopId);
    let workers = await getDb().collection(DELIVERY_WORKERS).find({}).toArray();
    let assignments = await getDb().collection(DELIVERY_ASSIGNMENTS).find({}).toArray();
    if (shopId) {
      workers = workers.filter((worker: any) => clean(worker.shopId || worker.shop_id) === shopId);
      assignments = assignments.filter((assignment: any) => clean(assignment.shopId || assignment.shop_id) === shopId);
    }
    res.json(toSuccess('Delivery analytics fetched.', {
      stats: {
        totalWorkers: workers.length,
        activeWorkers: workers.filter((worker: any) => ['active', 'online', 'busy'].includes(String(worker.status || '').toLowerCase())).length,
        suspendedWorkers: workers.filter((worker: any) => ['suspended', 'blocked'].includes(String(worker.status || '').toLowerCase())).length,
        activeAssignments: assignments.filter((assignment: any) => ['assigned', 'accepted', 'picked_up', 'in_transit'].includes(String(assignment.status || '').toLowerCase())).length,
        completedAssignments: assignments.filter((assignment: any) => ['delivered', 'completed'].includes(String(assignment.status || '').toLowerCase())).length,
      },
    }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load delivery analytics.', data: null, error: String(error) });
  }
});

router.get('/service/analytics', async (req, res) => {
  try {
    const shopId = clean(req.query.shopId);
    let workers = await getDb().collection(SERVICE_WORKERS).find({}).toArray();
    let assignments = await getDb().collection(SERVICE_ASSIGNMENTS).find({}).toArray();
    if (shopId) {
      workers = workers.filter((worker: any) => clean(worker.shopId || worker.shop_id) === shopId);
      assignments = assignments.filter((assignment: any) => clean(assignment.shopId || assignment.shop_id) === shopId);
    }
    res.json(toSuccess('Service analytics fetched.', {
      stats: {
        totalWorkers: workers.length,
        activeWorkers: workers.filter((worker: any) => ['active', 'online', 'busy'].includes(String(worker.status || '').toLowerCase())).length,
        suspendedWorkers: workers.filter((worker: any) => ['suspended', 'blocked'].includes(String(worker.status || '').toLowerCase())).length,
        activeAssignments: assignments.filter((assignment: any) => ['assigned', 'accepted', 'in_progress', 'paused'].includes(String(assignment.status || '').toLowerCase())).length,
        completedAssignments: assignments.filter((assignment: any) => ['completed'].includes(String(assignment.status || '').toLowerCase())).length,
      },
    }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load service analytics.', data: null, error: String(error) });
  }
});

router.get('/delivery/cod/status', async (_req, res) => {
  try {
    const assignments = await getDb().collection(DELIVERY_ASSIGNMENTS).find({ isCOD: true }).toArray();
    const totalDue = assignments.reduce((sum: number, assignment: any) => sum + Number(assignment.codAmount || 0), 0);
    const settledAssignments = assignments.filter((assignment: any) => String(assignment.codSettlementStatus || 'pending') === 'settled');
    const totalCollected = settledAssignments.reduce((sum: number, assignment: any) => sum + Number(assignment.codAmount || 0), 0);
    const pending = Math.max(0, totalDue - totalCollected);
    const pendingCount = assignments.filter((assignment: any) => String(assignment.codSettlementStatus || 'pending') !== 'settled').length;
    const settledCount = settledAssignments.length;
    const flaggedCount = assignments.filter((assignment: any) => ['flagged', 'disputed'].includes(String(assignment.codSettlementStatus || '').toLowerCase())).length;
    const averageTicket = assignments.length > 0 ? totalDue / assignments.length : 0;
    const settlementRate = assignments.length > 0 ? (settledCount / assignments.length) * 100 : 0;

    res.json(toSuccess('COD summary fetched.', {
      summary: {
        totalDue,
        totalCollected,
        pending,
        pendingCount,
        settledCount,
        collectedCount: settledCount,
        flaggedCount,
        averageTicket,
        settlementRate,
      },
    }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load COD summary.', data: null, error: String(error) });
  }
});

router.get('/delivery/cod/settlements', async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.max(1, Number(req.query.limit || 25));
    const status = clean(req.query.status);
    const employeeId = clean(req.query.employeeId);
    const q = clean(req.query.q);
    const filter: Record<string, unknown> = {};

    if (status) {
      filter.status = status;
    }

    if (employeeId) {
      filter.employeeId = employeeId;
    }

    if (q) {
      filter.$or = [
        { settlementBatchId: new RegExp(q, 'i') },
        { employeeId: new RegExp(q, 'i') },
        { notes: new RegExp(q, 'i') },
        { processedBy: new RegExp(q, 'i') },
      ];
    }

    const collection = getDb().collection(DELIVERY_COD_SETTLEMENTS);
    const total = await collection.countDocuments(filter);
    const settlements = await collection.find(filter).sort({ processedAt: -1, createdAt: -1 }).skip((page - 1) * limit).limit(limit).toArray();
    res.json(toSuccess('COD settlements fetched.', { settlements, total, page, pages: Math.max(1, Math.ceil(total / limit)) }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load COD settlements.', data: null, error: String(error) });
  }
});

router.post('/delivery/cod/settlements/process', async (req, res) => {
  try {
    const assignmentIds = Array.isArray(req.body.assignmentIds)
      ? req.body.assignmentIds.map((item: unknown) => clean(item)).filter(Boolean)
      : [];
    const employeeId = clean(req.body.employeeId);
    const adminId = String(req.body.adminId || req.body.performedBy || 'admin');
    const status = clean(req.body.status || 'settled') || 'settled';
    const notes = clean(req.body.notes || req.body.reason || 'COD settlement processed');
    const assignmentCollection = getDb().collection(DELIVERY_ASSIGNMENTS);

    const filter: Record<string, unknown> = { isCOD: true };
    if (assignmentIds.length > 0) {
      filter.assignmentId = { $in: assignmentIds };
    } else if (employeeId) {
      filter.employeeId = employeeId;
      filter.codSettlementStatus = { $ne: 'settled' };
    } else {
      filter.codSettlementStatus = { $ne: 'settled' };
    }

    const assignments = await assignmentCollection.find(filter).toArray();

    if (assignments.length === 0) {
      return res.status(404).json({ success: false, message: 'No COD assignments matched the settlement request.', data: null, error: null });
    }

    const settlementBatchId = nextId('DLV-COD-BATCH', await getDb().collection(DELIVERY_COD_SETTLEMENTS).countDocuments({}));
    const now = new Date().toISOString();
    const totalAmount = assignments.reduce((sum: number, assignment: any) => sum + Number(assignment.codAmount || 0), 0);

    await assignmentCollection.updateMany(
      { assignmentId: { $in: assignments.map((assignment: any) => String(assignment.assignmentId)) } },
      {
        $set: {
          codSettlementStatus: status,
          codSettledAt: now,
          codSettlementBatchId: settlementBatchId,
          codSettlementNotes: notes,
          codCollectedBy: employeeId || null,
          updatedAt: now,
        },
      },
    );

    const settlementDocument = {
      settlementBatchId,
      assignmentIds: assignments.map((assignment: any) => String(assignment.assignmentId)),
      employeeId: employeeId || null,
      status,
      totalAmount,
      settledCount: assignments.length,
      notes,
      processedBy: adminId,
      processedAt: now,
      createdAt: now,
      updatedAt: now,
    };

    await getDb().collection(DELIVERY_COD_SETTLEMENTS).insertOne(settlementDocument);

    await writeActivity(DELIVERY_ACTIVITY, {
      employeeId: employeeId || adminId,
      action: 'cod_settlement_processed',
      adminId,
      details: settlementDocument,
    });

    res.json(toSuccess('COD settlement processed.', settlementDocument));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to process COD settlement.', data: null, error: String(error) });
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
    const employeeId = clean(req.query.employeeId);
    const filter: Record<string, unknown> = {};

    if (employeeId) {
      filter.employeeId = employeeId;
    }

    const total = await getDb().collection(SERVICE_STATUS_LOGS).countDocuments(filter);
    const logs = await getDb().collection(SERVICE_STATUS_LOGS).find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).toArray();
    res.json(toSuccess('Service work sessions fetched.', { logs, total, page, pages: Math.max(1, Math.ceil(total / limit)) }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load work sessions.', data: null, error: String(error) });
  }
});

router.get('/delivery/status-logs', async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.max(1, Number(req.query.limit || 25));
    const employeeId = clean(req.query.employeeId);
    const filter: Record<string, unknown> = {};
    if (employeeId) {
      filter.employeeId = employeeId;
    }

    const total = await getDb().collection(DELIVERY_AGENT_STATUS_LOGS).countDocuments(filter);
    const logs = await getDb().collection(DELIVERY_AGENT_STATUS_LOGS).find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).toArray();
    res.json(toSuccess('Delivery status logs fetched.', { logs, total, page, pages: Math.max(1, Math.ceil(total / limit)) }));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load delivery status logs.', data: null, error: String(error) });
  }
});

router.get('/service/status-logs', async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.max(1, Number(req.query.limit || 25));
    const employeeId = clean(req.query.employeeId);
    const filter: Record<string, unknown> = {};

    if (employeeId) {
      filter.employeeId = employeeId;
    }

    const total = await getDb().collection(SERVICE_STATUS_LOGS).countDocuments(filter);
    const logs = await getDb().collection(SERVICE_STATUS_LOGS).find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).toArray();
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
