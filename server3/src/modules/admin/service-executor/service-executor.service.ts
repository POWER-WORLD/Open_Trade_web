// NOTE: Requires MongoDB connection wiring in server3. This file implements core logic
// and expects a `getDb()` helper to be available in your server3 codebase. Replace
// getDb() with your project's DB access pattern.

import { ObjectId } from 'mongodb';
import { ServiceExecutorApplication, ServiceExecutor, ServiceAssignment, ServiceActivityLog } from '../../../types/serviceExecutor';

const COLLECTION_APPLICATIONS = 'service_executor_applications';
const COLLECTION_EXECUTORS = 'service_executors';
const COLLECTION_ASSIGNMENTS = 'service_executor_assignments';
const COLLECTION_ACTIVITY = 'service_executor_activity_logs';

// Placeholder getDb - integrate with server3's DB connector
function getDb() {
  // TODO: Replace with real MongoDB client/connection used by server3
  // Example: return globalThis.__MONGO_DB_CONN__; or import from a db module
  // For now this will throw so integrator knows to wire DB
  // eslint-disable-next-line @typescript-eslint/no-throw-literal
  throw new Error('getDb() not implemented - wire your MongoDB connection');
}

export async function listPendingApplications({ q, city, state, category, page = 1, limit = 20 }: any) {
  const db = getDb();
  const filter: any = { status: 'pending' };
  if (q) filter.$text = { $search: q };
  if (city) filter.city = city;
  if (state) filter.state = state;
  if (category) filter.serviceCategories = category;

  const skip = (page - 1) * limit;
  const total = await db.collection(COLLECTION_APPLICATIONS).countDocuments(filter);
  const applications = await db.collection(COLLECTION_APPLICATIONS).find(filter).sort({ submittedAt: -1 }).skip(skip).limit(limit).toArray();

  return { total, page, limit, applications };
}

export async function getApplicationById(applicationId: string) {
  const db = getDb();
  const app = await db.collection(COLLECTION_APPLICATIONS).findOne({ applicationId });
  return app as ServiceExecutorApplication | null;
}

function generateEmployeeIdCandidate(year: number, seq: number) {
  return `SRV-${year}-${String(seq).padStart(4, '0')}`;
}

async function generateUniqueEmployeeId() {
  const db = getDb();
  const year = new Date().getFullYear();
  // find last created executor for this year
  const regex = new RegExp(`^SRV-${year}-(\\d{4})$`);
  const last = await db.collection(COLLECTION_EXECUTORS).find({ employeeId: { $regex: `^SRV-${year}-` } }).sort({ createdAt: -1 }).limit(1).toArray();
  let seq = 1;
  if (last && last.length > 0) {
    const match = last[0].employeeId.match(/-(\d{4})$/);
    if (match) seq = parseInt(match[1], 10) + 1;
  }

  // try candidates, ensure uniqueness
  for (let i = 0; i < 10; i++) {
    const candidate = generateEmployeeIdCandidate(year, seq + i);
    const exists = await db.collection(COLLECTION_EXECUTORS).findOne({ employeeId: candidate });
    if (!exists) return candidate;
  }
  // fallback random
  return `SRV-${year}-${String(Math.floor(Math.random() * 9000) + 1000)}`;
}

export async function approveApplication(applicationId: string, { password, assignedZones, assignedCategories }: any, adminId?: string) {
  const db = getDb();
  const app = await getApplicationById(applicationId);
  if (!app) throw new Error('Application not found');
  if (app.status !== 'pending' && app.status !== 'under_review') throw new Error('Cannot approve application in current status');

  const employeeId = await generateUniqueEmployeeId();
  // NOTE: Use secure hashing in production (bcrypt). Here we store a placeholder hashedPassword.
  const hashedPassword = Buffer.from(password).toString('base64');

  const executor: ServiceExecutor = {
    employeeId,
    fullName: app.fullName,
    firstName: app.firstName || app.fullName.split(' ')[0],
    lastName: app.lastName || '',
    email: app.email,
    phone: app.phone,
    hashedPassword,
    status: 'active',
    serviceCategories: assignedCategories,
    assignedZones,
    rating: 5,
    completedServices: 0,
    earnings: 0,
    online: false,
    createdAt: new Date().toISOString(),
  };

  const res = await db.collection(COLLECTION_EXECUTORS).insertOne(executor as any);
  await db.collection(COLLECTION_APPLICATIONS).updateOne({ applicationId }, { $set: { status: 'approved', adminNotes: (app.adminNotes || []).concat([`Approved by ${adminId || 'system'}`]) } });

  // activity log
  const log: ServiceActivityLog = { action: 'application_approved', applicationId, adminId, employeeId, createdAt: new Date().toISOString() } as any;
  await db.collection(COLLECTION_ACTIVITY).insertOne(log as any);

  return { employeeId };
}

export async function rejectApplication(applicationId: string, { reason, resubmissionRequiredFor }: any, adminId?: string) {
  const db = getDb();
  const app = await getApplicationById(applicationId);
  if (!app) throw new Error('Application not found');
  await db.collection(COLLECTION_APPLICATIONS).updateOne({ applicationId }, { $set: { status: resubmissionRequiredFor && resubmissionRequiredFor.length ? 'resubmission_required' : 'rejected', adminNotes: (app.adminNotes || []).concat([`Rejected by ${adminId || 'system'}: ${reason}`]) } });

  const log: ServiceActivityLog = { action: 'application_rejected', applicationId, adminId, details: { reason, resubmissionRequiredFor }, createdAt: new Date().toISOString() } as any;
  await db.collection(COLLECTION_ACTIVITY).insertOne(log as any);

  return { success: true };
}

export async function listExecutors({ region, status, q, page = 1, limit = 20 }: any) {
  const db = getDb();
  const filter: any = {};
  if (region) filter.assignedZones = region;
  if (status) filter.status = status;
  if (q) filter.$text = { $search: q };
  const skip = (page - 1) * limit;
  const total = await db.collection(COLLECTION_EXECUTORS).countDocuments(filter);
  const executors = await db.collection(COLLECTION_EXECUTORS).find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).toArray();
  return { total, page, limit, executors };
}

export async function getExecutorById(employeeId: string) {
  const db = getDb();
  const executor = await db.collection(COLLECTION_EXECUTORS).findOne({ employeeId });
  return executor as ServiceExecutor | null;
}

export async function updateExecutor(employeeId: string, updates: any, adminId?: string) {
  const db = getDb();
  const now = new Date().toISOString();
  updates.updatedAt = now;
  await db.collection(COLLECTION_EXECUTORS).updateOne({ employeeId }, { $set: updates });
  const log: ServiceActivityLog = { action: 'executor_updated', employeeId, adminId, details: updates, createdAt: now } as any;
  await db.collection(COLLECTION_ACTIVITY).insertOne(log as any);
  return { success: true };
}

export async function resetExecutorPassword(employeeId: string, newPassword: string, adminId?: string) {
  const db = getDb();
  const hashedPassword = Buffer.from(newPassword).toString('base64');
  await db.collection(COLLECTION_EXECUTORS).updateOne({ employeeId }, { $set: { hashedPassword, updatedAt: new Date().toISOString() } });
  const log: ServiceActivityLog = { action: 'password_reset', employeeId, adminId, createdAt: new Date().toISOString() } as any;
  await db.collection(COLLECTION_ACTIVITY).insertOne(log as any);
  return { success: true };
}

export async function createAssignment(payload: ServiceAssignment, adminId?: string) {
  const db = getDb();
  payload.assignmentId = 'ASSIGN-' + Date.now();
  payload.createdAt = new Date().toISOString();
  await db.collection(COLLECTION_ASSIGNMENTS).insertOne(payload as any);
  const log: ServiceActivityLog = { action: 'assignment_created', adminId, details: { assignmentId: payload.assignmentId, employeeId: payload.employeeId }, createdAt: new Date().toISOString() } as any;
  await db.collection(COLLECTION_ACTIVITY).insertOne(log as any);
  return { assignmentId: payload.assignmentId };
}
