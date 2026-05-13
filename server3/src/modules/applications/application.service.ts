import { AppError } from '../../utils/appError';
import type { ApplicationStatus, ApplicationRole } from '../../types/auth';
import type { DeliveryApplicationInput, ServiceExecutorApplicationInput, UploadManifestInput } from './application.schema';

type ApplicationDocument = UploadManifestInput;

type BaseApplicationRecord = {
  applicationNumber: string;
  role: ApplicationRole;
  fullName: string;
  phone: string;
  email: string;
  status: ApplicationStatus;
  submittedAt: string;
  updatedAt: string;
  reviewEta: string;
  employeeId: string | null;
  activatedAt: string | null;
  rejectedReason: string | null;
  draft: Record<string, unknown>;
};

type ApplicationLog = {
  status: ApplicationStatus;
  label: string;
  note?: string | null;
  createdAt: string;
};

const deliveryApplications = new Map<string, BaseApplicationRecord>();
const serviceExecutorApplications = new Map<string, BaseApplicationRecord>();
const applicationDocuments = new Map<string, ApplicationDocument[]>();
const applicationLogs = new Map<string, ApplicationLog[]>();

function todayStamp() {
  const now = new Date();
  return now.toISOString().slice(0, 10).replace(/-/g, '');
}

function nextNumber(prefix: string, counter: number) {
  return `${prefix}-${todayStamp()}-${String(counter).padStart(4, '0')}`;
}

function collectionForRole(role: ApplicationRole) {
  return role === 'delivery_person' ? deliveryApplications : serviceExecutorApplications;
}

function expectedUploads(role: ApplicationRole) {
  return role === 'delivery_person'
    ? ['profile_photo', 'government_id', 'driving_license']
    : ['profile_photo', 'government_id', 'certification', 'portfolio'];
}

function validateUploads(role: ApplicationRole, uploads: ApplicationDocument[]) {
  const required = expectedUploads(role);
  for (const item of required) {
    if (!uploads.some((upload) => upload.type === item)) {
      throw new AppError(400, 'Required documents are missing.', { missing: required.filter((entry) => !uploads.some((upload) => upload.type === entry)) });
    }
  }

  for (const upload of uploads) {
    if (!upload.mimeType.startsWith('image/') && upload.mimeType !== 'application/pdf') {
      throw new AppError(400, 'Unsupported upload format.', { fileName: upload.fileName });
    }
  }
}

function buildLogs(record: BaseApplicationRecord, note?: string | null): ApplicationLog[] {
  return [
    {
      status: 'pending',
      label: 'Application received',
      note: 'The application is queued for review.',
      createdAt: record.submittedAt,
    },
    {
      status: record.status,
      label:
        record.status === 'under_review'
          ? 'Under review'
          : record.status === 'approved'
            ? 'Approved'
            : record.status === 'rejected'
              ? 'Rejected'
              : record.status === 'resubmission_required'
                ? 'Resubmission required'
                : 'Pending',
      note: note ?? null,
      createdAt: record.updatedAt,
    },
  ];
}

function toResult(record: BaseApplicationRecord, logs: ApplicationLog[]) {
  return {
    applicationNumber: record.applicationNumber,
    role: record.role,
    fullName: record.fullName,
    phone: record.phone,
    email: record.email,
    status: record.status,
    employeeId: record.employeeId,
    activatedAt: record.activatedAt,
    rejectedReason: record.rejectedReason,
    logs,
  };
}

function findDuplicate(email: string, phone: string) {
  for (const record of [...deliveryApplications.values(), ...serviceExecutorApplications.values()]) {
    if (record.email.toLowerCase() === email.toLowerCase() || record.phone === phone) {
      return record;
    }
  }
  return null;
}

function createRecord(role: ApplicationRole, payload: DeliveryApplicationInput | ServiceExecutorApplicationInput) {
  const collection = collectionForRole(role);
  const prefix = role === 'delivery_person' ? 'DLV' : 'EXE';
  const counter = collection.size + 1;
  const applicationNumber = nextNumber(prefix, counter);
  const now = new Date().toISOString();

  const duplicate = findDuplicate(payload.email, payload.phone);
  if (duplicate) {
    throw new AppError(409, 'An application already exists for this email or phone number.', {
      applicationNumber: duplicate.applicationNumber,
    });
  }

  validateUploads(role, payload.uploads);

  const record: BaseApplicationRecord = {
    applicationNumber,
    role,
    fullName: payload.fullName,
    phone: payload.phone,
    email: payload.email,
    status: 'pending',
    submittedAt: now,
    updatedAt: now,
    reviewEta: '24-48 business hours',
    employeeId: null,
    activatedAt: null,
    rejectedReason: null,
    draft: payload,
  };

  collection.set(applicationNumber, record);
  applicationDocuments.set(applicationNumber, payload.uploads);
  applicationLogs.set(applicationNumber, buildLogs(record));

  return record;
}

function findByNumber(applicationNumber: string) {
  return deliveryApplications.get(applicationNumber) ?? serviceExecutorApplications.get(applicationNumber) ?? null;
}

function findByIdentifier(identifier: string) {
  const normalized = identifier.trim().toLowerCase();
  for (const record of [...deliveryApplications.values(), ...serviceExecutorApplications.values()]) {
    if (
      record.email.toLowerCase() === normalized ||
      record.phone.toLowerCase() === normalized ||
      record.applicationNumber.toLowerCase() === normalized
    ) {
      return record;
    }
  }
  return null;
}

export const applicationService = {
  submitDeliveryApplication(payload: DeliveryApplicationInput) {
    const record = createRecord('delivery_person', payload);
    return {
      applicationNumber: record.applicationNumber,
      status: record.status,
      role: record.role,
      reviewEta: record.reviewEta,
      submittedAt: record.submittedAt,
    };
  },

  submitServiceExecutorApplication(payload: ServiceExecutorApplicationInput) {
    const record = createRecord('service_operator', payload);
    return {
      applicationNumber: record.applicationNumber,
      status: record.status,
      role: record.role,
      reviewEta: record.reviewEta,
      submittedAt: record.submittedAt,
    };
  },

  getStatus(params: { applicationNumber?: string; identifier?: string }) {
    const record = params.applicationNumber ? findByNumber(params.applicationNumber) : findByIdentifier(params.identifier ?? '');
    if (!record) {
      throw new AppError(404, 'Application not found.');
    }

    const logs = applicationLogs.get(record.applicationNumber) ?? buildLogs(record);
    return toResult(record, logs);
  },

  getDocuments(applicationNumber: string) {
    return applicationDocuments.get(applicationNumber) ?? [];
  },
};