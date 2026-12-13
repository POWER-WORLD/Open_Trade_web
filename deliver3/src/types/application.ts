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
  shop_id: string;
  seller_id: string;
  shop_name: string;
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
  shop_id: string;
  shop_name: string;
  seller_id?: string;
  address_line_1: string;
  city: string;
  state: string;
  country: string;
  address_pin_code: string;
  emergencyContact: string;
  availability: string;
}

export interface DeliveryApplicationDraft extends BaseApplicationDraft {
  previousDeliveryExperience: string;
  preferredDeliveryZones: string;
  languagePreferences: string;
  delivery_vehicle_type: string;
  delivery_vehicle_number: string;
}

export interface ServiceExecutorApplicationDraft extends BaseApplicationDraft {
  skills: string;
  yearsOfExperience: string;
  certifications: string;
  categories: string[];
  subcategories: string[];
  preferredWorkingZones: string;
  previousCompanyDetails: string;
  portfolioNote: string;
}

export interface ApplicationSubmissionResult {
  applicationNumber: string;
  status: ApplicationStatus;
  role: ApplicationRole;
  shop_id?: string;
  shop_name?: string;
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
  shop_id?: string | null;
  shop_name?: string | null;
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
  shop_id?: string | null;
  shop_name?: string | null;
  status: string;
  name: string;
  email: string;
  mustChangePassword?: boolean;
  passwordResetRequired?: boolean;
  tokenScope?: "password_reset_only" | "full_access";
  isTemporaryPassword?: boolean;
}