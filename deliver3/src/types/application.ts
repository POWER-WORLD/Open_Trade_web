export type ApplicationRole = "delivery-agent" | "service-executor";

export type ApplicationStatus =
  | "pending"
  | "under_review"
  | "approved"
  | "rejected"
  | "resubmission_required";

export type ApplicationDocumentType =
  | "profile_photo"
  | "government_id"
  | "driving_license"
  | "certification"
  | "portfolio"
  | "work_image";

export interface ApplicationDocumentDraft {
  type: ApplicationDocumentType;
  label: string;
  files: File[];
}

export interface ApplicationUploadManifest {
  type: ApplicationDocumentType;
  label: string;
  fileName: string;
  mimeType: string;
  size: number;
  url: string;
  publicId?: string | null;
  resourceType?: string | null;
  uploadedAt: string;
}

export interface ShopOption {
  shopId: string;
  sellerId: string;
  shopName: string;
  shopType: "goods" | "services" | "hybrid_seller";
  sellerTypeLabel: string;
  shopStatus: string;
  city?: string;
  state?: string;
  address?: string;
  description?: string;
}

export interface BaseApplicationDraft {
  fullName: string;
  phone: string;
  email: string;
  shopId: string;
  shopName: string;
  sellerId?: string;
  address_line_1?: string;
  address: string;
  city: string;
  state: string;
  country: string;
  address_pin_code?: string;
  pincode: string;
  emergencyContact: string;
  availability: string;
}

export interface DeliveryApplicationDraft extends BaseApplicationDraft {
  previousDeliveryExperience: string;
  preferredDeliveryZones: string;
  languagePreferences: string;
  delivery_vehicle_type: string;
  vehicleType?: string;
  delivery_vehicle_number: string;
  vehicleNumber?: string;
}

export interface ServiceExecutorApplicationDraft extends BaseApplicationDraft {
  skills: string;
  yearsOfExperience: string;
  certifications: string;
  serviceCategories: string;
  preferredWorkingZones: string;
  previousCompanyDetails: string;
  portfolioNote: string;
}

export interface ApplicationSubmissionResult {
  applicationNumber: string;
  status: ApplicationStatus;
  role: ApplicationRole;
  shopId?: string;
  shopName?: string;
  reviewEta: string;
  submittedAt: string;
}

export interface ApplicationStatusLog {
  status: ApplicationStatus;
  label: string;
  note?: string | null;
  createdAt: string;
}

export interface ApplicationStatusResult {
  applicationNumber: string;
  role: ApplicationRole;
  fullName: string;
  phone: string;
  email: string;
  shopId?: string | null;
  shopName?: string | null;
  status: ApplicationStatus;
  employeeId?: string | null;
  activatedAt?: string | null;
  temporaryPassword?: string | null;
  mustChangePassword?: boolean;
  isTemporaryPassword?: boolean;
  rejectedReason?: string | null;
  logs: ApplicationStatusLog[];
}

export interface ApplicationLoginResult {
  token: string;
  role: ApplicationRole;
  employeeId: string;
  status: string;
  name: string;
  email: string;
  mustChangePassword?: boolean;
  isTemporaryPassword?: boolean;
}