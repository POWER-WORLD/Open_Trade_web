import { AppError } from '../../utils/appError';
import { getMongoDb } from '../../database/mongodb';
import type { DeliveryApplicationInput, ServiceExecutorApplicationInput, UploadManifestInput } from './application.schema';

type ApplicationDocument = UploadManifestInput;

const DELIVERY_APPLICATIONS = 'delivery_agent_applications';
const SERVICE_APPLICATIONS = 'service_executor_applications';

function clean(value: unknown) {
  return String(value ?? '').trim();
}

async function createApplication(collectionName: string, role: 'delivery-agent' | 'service-executor', body: Record<string, unknown>) {
  const collection = getMongoDb().collection(collectionName);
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

export const applicationService = {
  async submitDeliveryApplication(payload: DeliveryApplicationInput) {
    try {
      const document = await createApplication(DELIVERY_APPLICATIONS, 'delivery-agent', payload as unknown as Record<string, unknown>);
      return {
        applicationNumber: document.applicationId,
        status: document.status,
        role: document.role,
        reviewEta: '24-48 business hours',
        submittedAt: document.submittedAt,
      };
    } catch (err) {
      throw new AppError(500, 'Failed to submit delivery application', { error: String(err) });
    }
  },

  async submitServiceExecutorApplication(payload: ServiceExecutorApplicationInput) {
    try {
      const document = await createApplication(SERVICE_APPLICATIONS, 'service-executor', payload as unknown as Record<string, unknown>);
      return {
        applicationNumber: document.applicationId,
        status: document.status,
        role: document.role,
        reviewEta: '24-48 business hours',
        submittedAt: document.submittedAt,
      };
    } catch (err) {
      throw new AppError(500, 'Failed to submit service executor application', { error: String(err) });
    }
  },

  async getStatus(params: { applicationNumber?: string; identifier?: string }) {
    try {
      const identifier = String(params.applicationNumber || params.identifier || '').trim();
      if (!identifier) throw new AppError(400, 'applicationId or identifier is required');
      const delivery = await getMongoDb().collection(DELIVERY_APPLICATIONS).findOne({ $or: [{ applicationId: identifier }, { email: identifier }, { phone: identifier }] });
      const service = await getMongoDb().collection(SERVICE_APPLICATIONS).findOne({ $or: [{ applicationId: identifier }, { email: identifier }, { phone: identifier }] });
      const application = delivery || service;
      if (!application) throw new AppError(404, 'Application not found');

      return {
        applicationNumber: String(application.applicationId || application.applicationNumber || ''),
        role: String(application.role || ''),
        fullName: String(application.fullName || ''),
        phone: String(application.phone || ''),
        email: String(application.email || ''),
        status: String(application.status || 'pending'),
        employeeId: application.employeeId ?? null,
        activatedAt: application.activatedAt ?? null,
        temporaryPassword: application.temporaryPassword ?? null,
        rejectedReason: application.rejectionReason ?? application.rejectedReason ?? null,
        logs: Array.isArray(application.logs) ? application.logs : [],
      };
    } catch (err) {
      if (err instanceof AppError) throw err;
      throw new AppError(500, 'Failed to fetch application status', { error: String(err) });
    }
  },

  getDocuments(_applicationNumber: string) {
    return [] as ApplicationDocument[];
  },
};