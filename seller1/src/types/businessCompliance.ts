export interface SharedBusinessData {
  country?: string;
  countryCode?: string;
  shop_type?: string;
  spaceType?: string;
  categories?: string[];
  subcategories?: string[];
  seller_full_name?: string;
  seller_date_of_birth?: string;
  shop_name?: string;
  businessLegalName?: string;
  shop_business_email?: string;
  businessContactEmail?: string;
  shop_business_phone?: string;
  businessContactPhone?: string;
  residentialAddress?: string;
  businessAddress?: string;
  seller_id?: string | number;
  shop_id?: string | number;
}

export interface EntityTypeOption {
  value: string;
  label: string;
  requiresCorporateReg: boolean;
  corporateRegField: string | null;
  corporateRegLabel: string | null;
  corporateRegRegex: string | null;
  corporateRegFormatHint: string | null;
  corporateDocField: string | null;
  requiresAuthorizedSignatory: boolean;
  panFourthCharHint: string;
}

export interface GstStatusOption {
  value: string;
  label: string;
  instructorNote: string;
}

export interface JurisdictionProfile {
  countryCode: string;
  countryName: string;
  taxIdLabel: string;
  taxIdField: string;
  taxIdRegex: string;
  taxIdFormatHint: string;
  indirectTaxLabel: string;
  indirectTaxField: string;
  indirectTaxRegex: string;
  indirectTaxFormatHint: string;
  msmeLabel: string;
  msmeRegex: string;
  msmeFormatHint: string;
}

export type ComplianceTierKey =
  | 'individual_micro'
  | 'commercial_smb'
  | 'enterprise_regulated';

export type ComplianceSectionKey =
  | 'personal_tax_identity'
  | 'gst_threshold_status'
  | 'corporate_registration'
  | 'premises_trade_licenses'
  | 'authorized_signatory_ubo';

export interface TierProfile {
  complianceTier: ComplianceTierKey;
  tierLabel: string;
  tierDescription: string;
  visibleCoreSections: ComplianceSectionKey[];
  allowedEntityTypes: string[];
  allowEntityUpgradeToggle: boolean;
  defaultEntityType: string;
  resolvedEntityType: string;
  defaultGstStatus: string;
  effectiveGstStatus: string;
  requiredCoreFields: string[];
  optionalCoreFields: string[];
  hiddenCoreFields: string[];
  triggeredByTierRule: string;
}

export interface ComplianceCoreField {
  key: string;
  section?: ComplianceSectionKey;
  label: string;
  fieldType: 'text' | 'select' | 'date' | 'textarea';
  required: boolean;
  isOptionalDrawer?: boolean;
  regex?: string;
  formatHint?: string;
  docField?: string;
  authority: string;
  instructorSummary: string;
  options?: Array<{ value: string; label: string; instructorNote?: string }>;
}

export interface ComplianceLicenseItem {
  code: string;
  title: string;
  authority: string;
  categoryGroup: string;
  numberField?: string;
  regex?: string;
  formatHint?: string;
  expiryRequired: boolean;
  renewalCycle?: string;
  docField?: string;
  instructorSummary: string;
  thresholdOrExemption?: string;
  requirementLevel: 'required' | 'recommended';
  triggeredBy: string[];
}

export interface CustomTaxonomyMatch {
  term: string;
  scope: 'category' | 'subcategory';
  matchedCodes: string[];
}

export interface UnmappedCustomTerm {
  term: string;
  scope: 'category' | 'subcategory';
}

export interface ComplianceRequirementsPayload {
  spaceType: string;
  countryCode: string;
  entityType: string;
  gstStatus?: string;
  tierProfile?: TierProfile;
  jurisdictionProfile: JurisdictionProfile;
  entityTypes: EntityTypeOption[];
  gstStatusOptions: GstStatusOption[];
  coreFields: ComplianceCoreField[];
  requiredItems: ComplianceLicenseItem[];
  recommendedItems: ComplianceLicenseItem[];
  customTaxonomyMatches: CustomTaxonomyMatch[];
  unmappedCustomTerms: UnmappedCustomTerm[];
}

export interface ComplianceCompletenessPayload {
  completedRequired: number;
  totalRequired: number;
  percentage: number;
  missingCodes: string[];
  expiringSoonCodes: string[];
  expiredCodes: string[];
}

export interface LicenseEntryState {
  licenseNumber?: string;
  issuingAuthority?: string;
  issueDate?: string;
  expiryDate?: string;
  noExpiry?: boolean;
  fileName?: string;
  fileType?: 'image' | 'pdf';
  fileUrl?: string;
  verificationStatus?: 'Pending' | 'Verified' | 'Rejected' | 'Expired';
  notes?: string;
}

export interface AdditionalCertificateItem {
  certificateName: string;
  providerName: string;
  complianceCode?: string;
  licenseNumber?: string;
  issueDate?: string;
  expiryDate?: string;
  noExpiry?: boolean;
  documentStatus?: 'Pending' | 'Verified' | 'Rejected' | 'Expired';
  fileName: string;
  fileType: 'image' | 'pdf';
  fileUrl: string;
}

export interface CustomComplianceDeclaration {
  term: string;
  hasApplicableLicense: boolean;
  notes: string;
  certificateFileUrl?: string;
}

export interface AuthorizedSignatoryState {
  name?: string;
  designation?: string;
  pan?: string;
  idProofFileUrl?: string;
  boardResolutionFileUrl?: string;
  beneficialOwnerDeclared?: boolean;
  beneficialOwnerName?: string;
}

export interface BusinessDetailState {
  entityType?: string;
  legalEntityName?: string;
  tradeOrBrandName?: string;
  dateOfIncorporationOrBirth?: string;
  registeredOfficeAddress?: string;
  panNumber?: string;
  gstStatus?: string;
  gstin?: string;
  gstNumber?: string;
  gstEnrollmentId?: string;
  cinOrLlpinOrRegNumber?: string;
  cinNumber?: string;
  udyamRegistrationNumber?: string;
  shopAndEstablishmentNumber?: string;
  municipalTradeLicenseNumber?: string;
  panCardFileUrl?: string;
  gstCertificateFileUrl?: string;
  certificateOfIncorporationFileUrl?: string;
  llpAgreementOrIncorporationFileUrl?: string;
  partnershipDeedFileUrl?: string;
  registrationCertificateFileUrl?: string;
  udyamCertificateFileUrl?: string;
  shopActCertificateFileUrl?: string;
  tradeLicenseFileUrl?: string;
  authorizedSignatoryName?: string;
  authorizedSignatoryPan?: string;
  authorizedSignatoryIdProofFileUrl?: string;
  authorizedSignatory?: AuthorizedSignatoryState;
  licenses?: Record<string, LicenseEntryState>;
  certificates?: AdditionalCertificateItem[];
  customComplianceDeclarations?: CustomComplianceDeclaration[];
  [key: string]: unknown;
}

