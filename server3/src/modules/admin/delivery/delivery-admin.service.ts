import { MongoClient, Db, Collection } from 'mongodb';
import { AppError } from '../../../utils/appError';
import { hashPassword } from '../../../utils/password';
import type {
  DeliveryAgentApplication,
  DeliveryAgent,
  DeliveryAgentAssignment,
  DeliveryAgentActivityLog,
  DeliveryCODRecord,
  DeliveryAgentEarnings,
  DeliveryAgentNotification,
  DeliveryAgentStatusLog,
} from '../../../types/delivery';
import type {
  DeliveryApplicationApprovalInput,
  DeliveryApplicationRejectionInput,
  DeliveryAgentUpdateInput,
  DeliveryAssignmentInput,
  DeliveryAssignmentReassignInput,
} from './delivery-admin.schema';

let mongoDb: Db | null = null;

export function setMongoDb(db: Db) {
  mongoDb = db;
}

function getDb(): Db {
  if (!mongoDb) {
    throw new AppError(500, 'MongoDB not initialized');
  }
  return mongoDb;
}

const COLLECTIONS = {
  applications: 'delivery_agent_applications',
  agents: 'delivery_agents',
  assignments: 'delivery_agent_assignments',
  activities: 'delivery_agent_activity_logs',
  cod: 'delivery_agent_cod',
  earnings: 'delivery_agent_earnings',
  notifications: 'delivery_agent_notifications',
  statusLogs: 'delivery_agent_status_logs',
};

// Helper functions
function generateEmployeeId(): string {
  const year = new Date().getFullYear();
  const counter = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `DLV-${year}-${counter}`;
}

async function ensureUniqueEmployeeId(): Promise<string> {
  const db = getDb();
  let employeeId: string;
  let exists = true;

  while (exists) {
    employeeId = generateEmployeeId();
    const agent = await db
      .collection<DeliveryAgent>(COLLECTIONS.agents)
      .findOne({ employeeId });
    exists = !!agent;
  }

  return employeeId!;
}

function buildActivityLog(
  employeeId: string | undefined,
  activityType: DeliveryAgentActivityLog['activityType'],
  description: string,
  metadata?: Record<string, unknown>,
  performedBy?: string,
): Partial<DeliveryAgentActivityLog> {
  return {
    logId: `LOG-${Date.now()}-${Math.random().toString(36).substring(7)}`,
    employeeId: employeeId || 'unknown',
    activityType,
    description,
    metadata,
    performedBy,
    createdAt: new Date(),
  };
}

type DeliveryApplicationRecord = DeliveryAgentApplication & {
  draft?: Record<string, unknown>;
};

function normalizeApplication(application: DeliveryApplicationRecord): DeliveryAgentApplication {
  const draft = application.draft ?? {};
  const vType = (application.delivery_vehicle_type || application.vehicleType || String(draft.delivery_vehicle_type || draft.vehicleType || '')) as any;
  const vNumber = application.delivery_vehicle_number || application.vehicleNumber || String(draft.delivery_vehicle_number || draft.vehicleNumber || '');
  const fullName = application.delivery_full_name || application.fullName || String(draft.delivery_full_name || draft.fullName || '');
  const email = application.delivery_email || application.email || String(draft.delivery_email || draft.email || '');
  const phone = application.delivery_phone_number || application.phone || String(draft.delivery_phone_number || draft.phone || '');
  const addressLine = application.address_line_1 || application.address || String(draft.address_line_1 || draft.address || '');
  const pinCode = application.address_pin_code || application.pincode || String(draft.address_pin_code || draft.pincode || '');

  return {
    ...application,
    delivery_id: application.delivery_id || application.applicationId,
    delivery_full_name: fullName,
    delivery_email: email,
    delivery_phone_number: phone,
    delivery_vehicle_type: vType,
    delivery_vehicle_number: vNumber,
    address_line_1: addressLine,
    address_pin_code: pinCode,
    fullName,
    email,
    phone,
    address: addressLine,
    pincode: pinCode,
    vehicleType: vType,
    vehicleNumber: vNumber,
    vehicleModel: application.vehicleModel || String(draft.vehicleModel || ''),
    previousDeliveryExperience:
      application.previousDeliveryExperience || String(draft.previousDeliveryExperience || draft.experience || ''),
    preferredDeliveryZones: Array.isArray(application.preferredDeliveryZones)
      ? application.preferredDeliveryZones
      : Array.isArray(draft.preferredDeliveryZones)
        ? (draft.preferredDeliveryZones as string[])
        : typeof draft.preferredDeliveryZones === 'string'
          ? String(draft.preferredDeliveryZones).split(/[;,\n]+/).map((value) => value.trim()).filter(Boolean)
          : [],
    languagePreferences: Array.isArray(application.languagePreferences)
      ? application.languagePreferences
      : Array.isArray(draft.languagePreferences)
        ? (draft.languagePreferences as string[])
        : typeof draft.languagePreferences === 'string'
          ? String(draft.languagePreferences).split(/[;,\n]+/).map((value) => value.trim()).filter(Boolean)
          : [],
    availability: application.availability || String(draft.availability || ''),
    emergencyContact: application.emergencyContact || String(draft.emergencyContact || ''),
    emergencyContactPhone: application.emergencyContactPhone || String(draft.emergencyContactPhone || ''),
    uploads: Array.isArray(application.uploads)
      ? application.uploads
      : Array.isArray(draft.uploads)
        ? (draft.uploads as DeliveryAgentApplication['uploads'])
        : [],
  };
}

// Pending Applications Management
export async function getPendingApplications(
  filter?: {
    city?: string;
    state?: string;
    delivery_vehicle_type?: string;
    vehicleType?: string;
    skip?: number;
    limit?: number;
  },
) {
  const db = getDb();
  const collection = db.collection<DeliveryAgentApplication>(COLLECTIONS.applications);

  const query: Record<string, unknown> = {
    status: 'pending',
  };

  if (filter?.city) query.city = filter.city;
  if (filter?.state) query.state = filter.state;
  const vType = filter?.delivery_vehicle_type || filter?.vehicleType;
  if (vType) {
    query.$or = [
      { delivery_vehicle_type: vType },
      { vehicleType: vType },
      { 'draft.delivery_vehicle_type': vType },
      { 'draft.vehicleType': vType },
    ];
  }

  const skip = filter?.skip || 0;
  const limit = filter?.limit || 20;

  const [applications, total] = await Promise.all([
    collection
      .find(query)
      .sort({ submittedAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),
    collection.countDocuments(query),
  ]);

  return {
    applications: applications.map((application) => normalizeApplication(application as DeliveryApplicationRecord)),
    total,
    page: Math.floor(skip / limit) + 1,
    pages: Math.ceil(total / limit),
  };
}

export async function getApplicationById(applicationId: string) {
  const db = getDb();
  const collection = db.collection<DeliveryAgentApplication>(COLLECTIONS.applications);

  const application = await collection.findOne({ applicationId });
  if (!application) {
    throw new AppError(404, 'Application not found');
  }

  return normalizeApplication(application as DeliveryApplicationRecord);
}

export async function approveDeliveryApplication(
  input: DeliveryApplicationApprovalInput,
  adminId: string,
) {
  const db = getDb();

  // Get the application
  const application = await getApplicationById(input.applicationId);

  // Generate employee ID
  const employeeId = await ensureUniqueEmployeeId();

  // Determine temporary password
  const finalPassword = input.tempPassword || input.password || 'openedtrade@123';

  // Hash password securely with bcrypt
  const passwordHash = await hashPassword(finalPassword);

  // Create delivery agent
  const agent: DeliveryAgent = {
    delivery_id: employeeId,
    delivery_full_name: application.delivery_full_name || application.fullName,
    delivery_email: application.delivery_email || application.email,
    delivery_phone_number: application.delivery_phone_number || application.phone,
    delivery_vehicle_type: application.delivery_vehicle_type || application.vehicleType,
    delivery_vehicle_number: application.delivery_vehicle_number || application.vehicleNumber,
    delivery_status: 'active',
    delivery_rating: 0,
    applicationId: input.applicationId,
    employeeId,
    agentId: employeeId,
    passwordHash,
    fullName: application.delivery_full_name || application.fullName,
    email: application.delivery_email || application.email,
    phone: application.delivery_phone_number || application.phone,
    address: application.address_line_1 || application.address,
    city: application.city,
    state: application.state,
    country: application.country,
    pincode: application.address_pin_code || application.pincode,
    vehicleType: application.vehicleType,
    vehicleNumber: application.vehicleNumber,
    assignedRegions: input.assignedRegions,
    status: 'active',
    mustChangePassword: true,
    isTemporaryPassword: true,
    accountActivatedAt: new Date(),
    completedDeliveries: 0,
    failedDeliveries: 0,
    averageDeliveryTime: 0,
    customerRating: 0,
    deliveryCompletionRate: 0,
    totalCODCollected: 0,
    pendingCODSettlement: 0,
    totalEarnings: 0,
    pendingEarnings: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  // Update application status
  await db
    .collection<DeliveryAgentApplication>(COLLECTIONS.applications)
    .updateOne(
      { applicationId: input.applicationId },
      {
        $set: {
          status: 'approved',
          delivery_status: 'approved',
          employeeId,
          activatedAt: new Date().toISOString(),
          temporaryPassword: finalPassword,
          mustChangePassword: true,
          isTemporaryPassword: true,
          reviewedBy: adminId,
          reviewedAt: new Date(),
          reviewNotes: input.reviewNotes,
          updatedAt: new Date(),
        },
      },
    );

  // Create delivery agent
  await db.collection<DeliveryAgent>(COLLECTIONS.agents).insertOne(agent);

  // Log activity
  const activityLog = buildActivityLog(
    employeeId,
    'status_change',
    `Application approved. Employee ID: ${employeeId}`,
    { applicationId: input.applicationId, assignedRegions: input.assignedRegions },
    adminId,
  );

  await db
    .collection<DeliveryAgentActivityLog>(COLLECTIONS.activities)
    .insertOne(activityLog as DeliveryAgentActivityLog);

  // Create notification
  const notification: DeliveryAgentNotification = {
    notificationId: `NOTIF-${Date.now()}`,
    employeeId,
    type: 'order_assigned',
    title: 'Account Activated',
    message: `Your delivery agent account has been activated. Employee ID: ${employeeId}`,
    isRead: false,
    createdAt: new Date(),
  };

  await db.collection<DeliveryAgentNotification>(COLLECTIONS.notifications).insertOne(notification);

  return {
    success: true,
    employeeId,
    message: 'Application approved successfully',
  };
}

export async function rejectDeliveryApplication(
  input: DeliveryApplicationRejectionInput,
  adminId: string,
) {
  const db = getDb();

  const application = await getApplicationById(input.applicationId);

  const updateData: Partial<DeliveryAgentApplication> = {
    status: 'rejected',
    rejectionReason: input.reason,
    reviewedBy: adminId,
    reviewedAt: new Date(),
    updatedAt: new Date(),
  };

  if (input.resubmissionRequiredFor) {
    updateData.status = 'resubmission_required';
    updateData.resubmissionRequiredFor = input.resubmissionRequiredFor;
  }

  await db
    .collection<DeliveryAgentApplication>(COLLECTIONS.applications)
    .updateOne({ applicationId: input.applicationId }, { $set: updateData });

  // Log activity
  const activityLog = buildActivityLog(
    undefined,
    'status_change',
    `Application rejected/resubmission required: ${input.reason}`,
    { applicationId: input.applicationId },
    adminId,
  );

  await db
    .collection<DeliveryAgentActivityLog>(COLLECTIONS.activities)
    .insertOne(activityLog as DeliveryAgentActivityLog);

  return {
    success: true,
    message: updateData.status === 'rejected' ? 'Application rejected' : 'Resubmission required',
  };
}

// Approved Agents Management
export async function getApprovedAgents(filter?: {
  assignedRegion?: string;
  status?: string;
  skip?: number;
  limit?: number;
}) {
  const db = getDb();
  const collection = db.collection<DeliveryAgent>(COLLECTIONS.agents);

  const query: Record<string, unknown> = {};

  if (filter?.assignedRegion) {
    query.assignedRegions = filter.assignedRegion;
  }
  if (filter?.status) {
    query.status = filter.status;
  }

  const skip = filter?.skip || 0;
  const limit = filter?.limit || 20;

  const [agents, total] = await Promise.all([
    collection
      .find(query)
      .sort({ accountActivatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),
    collection.countDocuments(query),
  ]);

  return {
    agents,
    total,
    page: Math.floor(skip / limit) + 1,
    pages: Math.ceil(total / limit),
  };
}

export async function getAgentByEmployeeId(employeeId: string) {
  const db = getDb();
  const collection = db.collection<DeliveryAgent>(COLLECTIONS.agents);

  const agent = await collection.findOne({ employeeId });
  if (!agent) {
    throw new AppError(404, 'Agent not found');
  }

  return agent;
}

export async function updateDeliveryAgent(input: DeliveryAgentUpdateInput, adminId: string) {
  const agent = await getAgentByEmployeeId(input.employeeId);

  const db = getDb();
  const updateData: Partial<DeliveryAgent> = {
    updatedAt: new Date(),
  };

  if (input.status && input.status !== agent.status) {
    updateData.status = input.status;

    // Log status change
    const statusLog: DeliveryAgentStatusLog = {
      statusLogId: `SLOG-${Date.now()}`,
      employeeId: input.employeeId,
      agentId: agent._id?.toString() || '',
      previousStatus: agent.status,
      newStatus: input.status,
      reason: input.reviewNotes || 'Admin update',
      performedBy: adminId,
      createdAt: new Date(),
    };

    await db
      .collection<DeliveryAgentStatusLog>(COLLECTIONS.statusLogs)
      .insertOne(statusLog);
  }

  if (input.assignedRegions) {
    updateData.assignedRegions = input.assignedRegions;
  }

  await db
    .collection<DeliveryAgent>(COLLECTIONS.agents)
    .updateOne({ employeeId: input.employeeId }, { $set: updateData });

  // Log activity
  const activityLog = buildActivityLog(
    input.employeeId,
    'profile_update',
    'Agent profile updated by admin',
    { changes: updateData },
    adminId,
  );

  await db
    .collection<DeliveryAgentActivityLog>(COLLECTIONS.activities)
    .insertOne(activityLog as DeliveryAgentActivityLog);

  return {
    success: true,
    message: 'Agent updated successfully',
  };
}

export async function resetDeliveryAgentPassword(
  input: { employeeId: string; newPassword: string },
  adminId: string,
) {
  const agent = await getAgentByEmployeeId(input.employeeId);

  const db = getDb();
  const passwordHash = await hashPassword(input.newPassword);

  await db
    .collection<DeliveryAgent>(COLLECTIONS.agents)
    .updateOne(
      { employeeId: input.employeeId },
      { $set: { passwordHash, updatedAt: new Date() } },
    );

  // Log activity
  const activityLog = buildActivityLog(
    input.employeeId,
    'password_reset',
    'Password reset by admin',
    {},
    adminId,
  );

  await db
    .collection<DeliveryAgentActivityLog>(COLLECTIONS.activities)
    .insertOne(activityLog as DeliveryAgentActivityLog);

  return {
    success: true,
    message: 'Password reset successfully',
    tempPassword: input.newPassword, // In production, send via secure channel
  };
}

// Delivery Assignments
export async function assignDelivery(input: DeliveryAssignmentInput, adminId: string) {
  const agent = await getAgentByEmployeeId(input.employeeId);

  const db = getDb();

  const assignment: DeliveryAgentAssignment = {
    assignmentId: `ASSIGN-${Date.now()}-${Math.random().toString(36).substring(7)}`,
    orderId: input.orderId,
    deliveryAgentId: agent._id?.toString() || '',
    employeeId: input.employeeId,
    pickupAddress: input.pickupAddress,
    deliveryAddress: input.deliveryAddress,
    customerName: input.customerName,
    customerPhone: input.customerPhone,
    isCOD: input.isCOD,
    codAmount: input.codAmount,
    status: 'assigned',
    assignedAt: new Date(),
    failureAttempts: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  await db
    .collection<DeliveryAgentAssignment>(COLLECTIONS.assignments)
    .insertOne(assignment);

  // Log activity
  const activityLog = buildActivityLog(
    input.employeeId,
    'delivery_completed',
    `Delivery assigned for order: ${input.orderId}`,
    { orderId: input.orderId, codAmount: input.codAmount },
    adminId,
  );

  await db
    .collection<DeliveryAgentActivityLog>(COLLECTIONS.activities)
    .insertOne(activityLog as DeliveryAgentActivityLog);

  // Create notification
  const notification: DeliveryAgentNotification = {
    notificationId: `NOTIF-${Date.now()}`,
    employeeId: input.employeeId,
    type: 'order_assigned',
    title: 'New Delivery Assigned',
    message: `A new delivery has been assigned. Order ID: ${input.orderId}`,
    isRead: false,
    metadata: { orderId: input.orderId },
    actionUrl: `/delivery/assignments/${assignment.assignmentId}`,
    createdAt: new Date(),
  };

  await db.collection<DeliveryAgentNotification>(COLLECTIONS.notifications).insertOne(notification);

  return {
    success: true,
    assignmentId: assignment.assignmentId,
    message: 'Delivery assigned successfully',
  };
}

export async function getActiveDeliveries(filter?: { employeeId?: string; skip?: number; limit?: number }) {
  const db = getDb();
  const collection = db.collection<DeliveryAgentAssignment>(COLLECTIONS.assignments);

  const query: Record<string, unknown> = {
    status: { $in: ['assigned', 'picked_up', 'in_transit'] },
  };

  if (filter?.employeeId) {
    query.employeeId = filter.employeeId;
  }

  const skip = filter?.skip || 0;
  const limit = filter?.limit || 50;

  const [assignments, total] = await Promise.all([
    collection
      .find(query)
      .sort({ assignedAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),
    collection.countDocuments(query),
  ]);

  return {
    assignments,
    total,
    page: Math.floor(skip / limit) + 1,
    pages: Math.ceil(total / limit),
  };
}

// COD Management
export async function getCODStatus() {
  const db = getDb();
  const collection = db.collection<DeliveryCODRecord>(COLLECTIONS.cod);

  const [collected, pending, settled] = await Promise.all([
    collection.countDocuments({ status: 'collected' }),
    collection.countDocuments({ status: 'pending' }),
    collection.countDocuments({ status: 'settled' }),
  ]);

  const totalAmount = await collection
    .aggregate([
      { $match: { status: 'collected' } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ])
    .toArray();

  return {
    totalCollected: totalAmount[0]?.total || 0,
    pendingCount: pending,
    settledCount: settled,
    collectedCount: collected,
  };
}

// Analytics
export async function getDeliveryAnalytics() {
  const db = getDb();

  const assignmentCollection = db.collection<DeliveryAgentAssignment>(COLLECTIONS.assignments);

  const [completed, failed, active] = await Promise.all([
    assignmentCollection.countDocuments({ status: 'delivered' }),
    assignmentCollection.countDocuments({ status: 'failed' }),
    assignmentCollection.countDocuments({ status: { $in: ['assigned', 'picked_up', 'in_transit'] } }),
  ]);

  const agentsCollection = db.collection<DeliveryAgent>(COLLECTIONS.agents);
  const totalAgents = await agentsCollection.countDocuments();
  const activeAgents = await agentsCollection.countDocuments({ status: 'active' });

  return {
    completedDeliveries: completed,
    failedDeliveries: failed,
    activeDeliveries: active,
    totalAgents,
    activeAgents,
    completionRate: totalAgents > 0 ? Math.round((completed / (completed + failed + active)) * 100) : 0,
  };
}

export async function getActivityMonitoring(filter?: { employeeId?: string; skip?: number; limit?: number }) {
  const db = getDb();
  const collection = db.collection<DeliveryAgentActivityLog>(COLLECTIONS.activities);

  const query: Record<string, unknown> = {};

  if (filter?.employeeId) {
    query.employeeId = filter.employeeId;
  }

  const skip = filter?.skip || 0;
  const limit = filter?.limit || 100;

  const [activities, total] = await Promise.all([
    collection
      .find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),
    collection.countDocuments(query),
  ]);

  return {
    activities,
    total,
    page: Math.floor(skip / limit) + 1,
    pages: Math.ceil(total / limit),
  };
}
