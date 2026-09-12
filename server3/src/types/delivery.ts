/**
 * Delivery Agent Management Types
 * MongoDB Collections for delivery operational platform
 */

export interface UploadManifest {
  type: 'profile_photo' | 'government_id' | 'driving_license' | 'supporting_document';
  label: string;
  fileName: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
  url: string;
  publicId?: string | null;
  resourceType?: string | null;
}

export interface DeliveryAgentApplication {
  _id?: string;
  applicationId: string;
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  country: string;
  pincode: string;
  
  // Vehicle Information
  vehicleType: 'motorcycle' | 'bicycle' | 'car' | 'van' | 'truck';
  vehicleNumber: string;
  vehicleModel?: string;
  
  // Experience
  previousDeliveryExperience: string; // months/years
  
  // Delivery Details
  preferredDeliveryZones: string[];
  languagePreferences: string[];
  availability: 'part_time' | 'full_time' | 'flexible';
  
  // Emergency Contact
  emergencyContact: string;
  emergencyContactPhone: string;
  
  // Documents
  uploads: UploadManifest[];
  
  // Application Status
  status: 'pending' | 'under_review' | 'approved' | 'rejected' | 'resubmission_required';
  rejectionReason?: string;
  resubmissionRequiredFor?: string[];
  
  // Admin Review
  reviewedBy?: string;
  reviewedAt?: Date;
  reviewNotes?: string;
  
  // Timestamps
  submittedAt: Date;
  updatedAt: Date;
}

export interface DeliveryAgent {
  _id?: string;
  applicationId: string;
  employeeId: string; // e.g., DLV-2026-0001
  agentId?: string;
  passwordHash?: string;
  
  // Personal Information
  fullName: string;
  email: string;
  phone: string;
  profileImage?: string;
  address: string;
  city: string;
  state: string;
  country: string;
  pincode: string;
  
  // Vehicle Information
  vehicleType: 'motorcycle' | 'bicycle' | 'car' | 'van' | 'truck';
  vehicleNumber: string;
  vehicleModel?: string;
  
  // Delivery Region Assignment
  assignedRegions: string[];
  
  // Account Status
  status: 'active' | 'suspended' | 'blocked' | 'unavailable' | 'offline' | 'on_delivery';
  accountActivatedAt: Date;
  lastLoginAt?: Date;
  
  // Performance Metrics
  completedDeliveries: number;
  failedDeliveries: number;
  averageDeliveryTime: number; // minutes
  customerRating: number; // 0-5
  deliveryCompletionRate: number; // percentage
  
  // COD Management
  totalCODCollected: number;
  pendingCODSettlement: number;
  
  // Earnings
  totalEarnings: number;
  pendingEarnings: number;
  
  // Timestamps
  createdAt: Date;
  updatedAt: Date;
}

export interface DeliveryAgentAssignment {
  _id?: string;
  assignmentId: string;
  orderId: string;
  deliveryAgentId: string;
  employeeId: string;
  
  // Assignment Details
  pickupAddress: string;
  deliveryAddress: string;
  customerName: string;
  customerPhone: string;
  
  // COD Information
  codAmount?: number;
  isCOD: boolean;
  
  // Status Tracking
  status: 'pending' | 'assigned' | 'picked_up' | 'in_transit' | 'delivered' | 'failed' | 'cancelled';
  
  // Timeline
  assignedAt: Date;
  pickedUpAt?: Date;
  deliveredAt?: Date;
  failedAt?: Date;
  
  // Failure Details
  failureReason?: string;
  failureAttempts: number;
  
  // Timestamps
  createdAt: Date;
  updatedAt: Date;
}

export interface DeliveryAgentActivityLog {
  _id?: string;
  logId: string;
  employeeId: string;
  agentId: string;
  
  // Activity Type
  activityType: 'login' | 'logout' | 'delivery_completed' | 'delivery_failed' | 'cod_collected' | 'status_change' | 'suspension' | 'password_reset' | 'profile_update';
  
  // Details
  description: string;
  metadata?: Record<string, unknown>;
  
  // Admin Action (if applicable)
  performedBy?: string; // admin ID
  
  // Timestamp
  createdAt: Date;
}

export interface DeliveryCODRecord {
  _id?: string;
  codId: string;
  orderId: string;
  deliveryAgentId: string;
  employeeId: string;
  
  // Amount
  amount: number;
  
  // Status
  status: 'pending' | 'collected' | 'settled';
  collectedAt?: Date;
  settledAt?: Date;
  
  // Settlement Information
  settlementBatchId?: string;
  
  // Timestamps
  createdAt: Date;
  updatedAt: Date;
}

export interface DeliveryAgentEarnings {
  _id?: string;
  earningId: string;
  employeeId: string;
  agentId: string;
  
  // Earning Details
  amount: number;
  earnType: 'delivery_commission' | 'bonus' | 'incentive' | 'deduction';
  
  // Reference
  orderId?: string;
  deliveryAssignmentId?: string;
  
  // Status
  status: 'pending' | 'completed' | 'settled';
  settledAt?: Date;
  
  // Timestamps
  createdAt: Date;
  updatedAt: Date;
}

export interface DeliveryAgentNotification {
  _id?: string;
  notificationId: string;
  employeeId: string;
  
  // Notification
  type: 'delivery_failed' | 'inactive_agent' | 'high_cod_pending' | 'suspicious_activity' | 'delivery_delay' | 'order_assigned';
  title: string;
  message: string;
  
  // Read Status
  isRead: boolean;
  readAt?: Date;
  
  // Metadata
  metadata?: Record<string, unknown>;
  actionUrl?: string;
  
  // Timestamps
  createdAt: Date;
}

export interface DeliveryAgentStatusLog {
  _id?: string;
  statusLogId: string;
  employeeId: string;
  agentId: string;
  
  // Status Change
  previousStatus: string;
  newStatus: string;
  reason: string;
  
  // Admin Action (if applicable)
  performedBy?: string; // admin ID
  
  // Timestamp
  createdAt: Date;
}

// Type for admin approval workflow
export interface AdminApprovalWorkflow {
  applicationId: string;
  employeeId: string; // newly generated
  password: string; // hashed in database
  assignedRegions: string[];
  approvedBy: string; // admin ID
  approvedAt: Date;
}

// Type for rejection workflow
export interface AdminRejectionWorkflow {
  applicationId: string;
  reason: string;
  resubmissionRequiredFor?: string[];
  rejectedBy: string; // admin ID
  rejectedAt: Date;
}
