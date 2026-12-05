export interface UploadManifest {
  filename: string;
  url: string;
  mimeType?: string;
  size?: number;
  publicId?: string | null;
  resourceType?: string | null;
  uploadedAt?: string;
}

export type ApplicationStatus = 'pending' | 'under_review' | 'approved' | 'rejected' | 'resubmission_required';

export interface ServiceExecutorApplication {
  _id?: string;
  applicationId: string;
  firstName: string;
  lastName?: string;
  fullName: string;
  email: string;
  phone: string;
  dob?: string;
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  categories: string[];
  subcategories: string[];
  experienceYears: number;
  certifications: UploadManifest[];
  documents: UploadManifest[]; // govt id, profile photo, etc.
  portfolio: string[]; // image URLs
  emergencyContact?: {
    name: string;
    phone: string;
  };
  preferredZones: string[];
  submittedAt: string;
  status: ApplicationStatus;
  adminNotes?: string[];
}

export type ExecutorStatus = 'active' | 'suspended' | 'blocked' | 'unavailable' | 'offline' | 'on_service';

export interface ServiceExecutor {
  _id?: string;
  employeeId: string; // SRV-YYYY-0001
  operatorId?: string;
  fullName: string;
  firstName?: string;
  lastName?: string;
  email: string;
  phone: string;
  hashedPassword?: string;
  passwordHash?: string;
  status: ExecutorStatus;
  mustChangePassword?: boolean;
  isTemporaryPassword?: boolean;
  categories: string[];
  subcategories: string[];
  assignedZones: string[];
  rating?: number;
  completedServices?: number;
  earnings?: number;
  online?: boolean;
  createdAt: Date | string;
  updatedAt?: Date | string;
}

export interface ServiceAssignment {
  _id?: string;
  assignmentId: string;
  order_id: string;
  employeeId: string;
  customerName: string;
  customerPhone: string;
  pickupAddress: string;
  deliveryAddress: string;
  isCOD?: boolean;
  codAmount?: number;
  status: 'assigned' | 'in_progress' | 'paused' | 'completed' | 'failed' | 'cancelled';
  createdAt: Date | string;
  updatedAt?: Date | string;
}

export interface ServiceActivityLog {
  _id?: string;
  employeeId?: string;
  applicationId?: string;
  action: string;
  admin_id?: string;
  details?: any;
  createdAt: Date | string;
}

export interface WorkSession {
  _id?: string;
  sessionId: string;
  employeeId: string;
  assignmentId?: string;
  startedAt: string;
  pausedAt?: string;
  resumedAt?: string;
  completedAt?: string;
  totalDurationSeconds?: number;
}
