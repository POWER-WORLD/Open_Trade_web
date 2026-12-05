import { ServiceExecutorApplication, ServiceExecutor, ServiceAssignment, ServiceActivityLog } from '../../../types/serviceExecutor';
import { getMongoDb } from '../../../database/mongodb';
import { hashPassword } from '../../../utils/password';
import { normalizeCategories, normalizeSubcategories, parseTaxonomyQueryParam } from '../../../utils/taxonomy';

const COLLECTION_APPLICATIONS = 'service_executor_applications';
const COLLECTION_EXECUTORS = 'service_executors';
const COLLECTION_ASSIGNMENTS = 'service_executor_assignments';
const COLLECTION_ACTIVITY = 'service_executor_activity_logs';

function getDb() {
  return getMongoDb();
}

export async function listPendingApplications({ q, city, state, categories, subcategories, page = 1, limit = 20 }: any) {
  const db = getDb();
  const filter: any = { status: 'pending' };
  if (q) filter.$text = { $search: q };
  if (city) filter.city = city;
  if (state) filter.state = state;
  const parsedCategories = parseTaxonomyQueryParam(categories);
  if (parsedCategories.length > 0) filter.categories = { $in: parsedCategories };
  const parsedSubcategories = parseTaxonomyQueryParam(subcategories);
  if (parsedSubcategories.length > 0) filter.subcategories = { $in: parsedSubcategories };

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

export async function approveApplication(applicationId: string, { password, tempPassword, assignedZones, categories, subcategories }: any, admin_id?: string) {
  const db = getDb();
  const app = await getApplicationById(applicationId);
  if (!app) throw new Error('Application not found');
  if (app.status !== 'pending' && app.status !== 'under_review') throw new Error('Cannot approve application in current status');

  const employeeId = await generateUniqueEmployeeId();
  const finalPassword = tempPassword || password || 'openedtrade@123';
  const passwordHash = await hashPassword(finalPassword);

  const resolvedCategories = normalizeCategories(
    categories?.length ? categories : (app.categories ?? (app as any).draft?.categories),
    ['general']
  );
  const resolvedSubcategories = normalizeSubcategories(
    subcategories !== undefined ? subcategories : (app.subcategories ?? (app as any).draft?.subcategories),
    []
  );

  const executor: ServiceExecutor = {
    employeeId,
    operatorId: employeeId,
    fullName: app.fullName,
    firstName: app.firstName || app.fullName.split(' ')[0],
    lastName: app.lastName || '',
    email: app.email,
    phone: app.phone,
    passwordHash,
    hashedPassword: passwordHash,
    status: 'active',
    mustChangePassword: true,
    isTemporaryPassword: true,
    categories: resolvedCategories,
    subcategories: resolvedSubcategories,
    assignedZones,
    rating: 5,
    completedServices: 0,
    earnings: 0,
    online: false,
    createdAt: new Date(),
  };

  const res = await db.collection(COLLECTION_EXECUTORS).insertOne(executor as any);
  await db.collection(COLLECTION_APPLICATIONS).updateOne(
    { applicationId },
    {
      $set: {
        status: 'approved',
        employeeId,
        temporaryPassword: finalPassword,
        mustChangePassword: true,
        isTemporaryPassword: true,
        activatedAt: new Date().toISOString(),
        adminNotes: (app.adminNotes || []).concat([`Approved by ${admin_id || 'system'}`]),
      },
    }
  );

  // activity log
  const log: ServiceActivityLog = { action: 'application_approved', applicationId, admin_id, employeeId, createdAt: new Date() } as any;
  await db.collection(COLLECTION_ACTIVITY).insertOne(log as any);

  return { employeeId };
}

export async function rejectApplication(applicationId: string, { reason, resubmissionRequiredFor }: any, admin_id?: string) {
  const db = getDb();
  const app = await getApplicationById(applicationId);
  if (!app) throw new Error('Application not found');
  await db.collection(COLLECTION_APPLICATIONS).updateOne({ applicationId }, { $set: { status: resubmissionRequiredFor && resubmissionRequiredFor.length ? 'resubmission_required' : 'rejected', adminNotes: (app.adminNotes || []).concat([`Rejected by ${admin_id || 'system'}: ${reason}`]) } });

  const log: ServiceActivityLog = { action: 'application_rejected', applicationId, admin_id, details: { reason, resubmissionRequiredFor }, createdAt: new Date() } as any;
  await db.collection(COLLECTION_ACTIVITY).insertOne(log as any);

  return { success: true };
}

export async function listExecutors({ region, status, categories, subcategories, q, page = 1, limit = 20 }: any) {
  const db = getDb();
  const filter: any = {};
  if (region) filter.assignedZones = region;
  if (status) filter.status = status;
  const parsedCategories = parseTaxonomyQueryParam(categories);
  if (parsedCategories.length > 0) filter.categories = { $in: parsedCategories };
  const parsedSubcategories = parseTaxonomyQueryParam(subcategories);
  if (parsedSubcategories.length > 0) filter.subcategories = { $in: parsedSubcategories };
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

export async function updateExecutor(employeeId: string, updates: any, admin_id?: string) {
  const db = getDb();
  const now = new Date();
  updates.updatedAt = now;
  await db.collection(COLLECTION_EXECUTORS).updateOne({ employeeId }, { $set: updates });
  const log: ServiceActivityLog = { action: 'executor_updated', employeeId, admin_id, details: updates, createdAt: now } as any;
  await db.collection(COLLECTION_ACTIVITY).insertOne(log as any);
  return { success: true };
}

export async function resetExecutorPassword(employeeId: string, newPassword: string, admin_id?: string) {
  const db = getDb();
  const passwordHash = await hashPassword(newPassword);
  await db.collection(COLLECTION_EXECUTORS).updateOne(
    { employeeId },
    { $set: { passwordHash, updatedAt: new Date() } }
  );
  const log: ServiceActivityLog = { action: 'password_reset', employeeId, admin_id, createdAt: new Date() } as any;
  await db.collection(COLLECTION_ACTIVITY).insertOne(log as any);
  return { success: true };
}

export async function createAssignment(
  payload: Omit<ServiceAssignment, 'assignmentId' | 'status' | 'createdAt'> & Partial<Pick<ServiceAssignment, 'status'>>,
  admin_id?: string,
) {
  const db = getDb();
  const assignmentId = 'ASSIGN-' + Date.now();
  const createdAt = new Date();
  const assignment: ServiceAssignment = {
    ...payload,
    assignmentId,
    status: payload.status || 'assigned',
    createdAt: createdAt as any,
  };
  await db.collection(COLLECTION_ASSIGNMENTS).insertOne(assignment as any);
  const log: ServiceActivityLog = { action: 'assignment_created', admin_id, details: { assignmentId, employeeId: assignment.employeeId }, createdAt: new Date() as any } as any;
  await db.collection(COLLECTION_ACTIVITY).insertOne(log as any);
  return { assignmentId };
}
