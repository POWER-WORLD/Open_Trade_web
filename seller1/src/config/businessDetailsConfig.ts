export const GROUP_KEYS = {
  A: 'A', // Individual / Solo
  B: 'B', // Registered Business
  C: 'C', // Manufacturing / Supply Chain
  D: 'D', // Licensed Professional
  E: 'E', // Local Physical Service
  F: 'F'  // Online / Agency / Enterprise
};

/* 
  16 Seller Types Mapping
*/

export const CATEGORY_TO_GROUP = {
  // GROUP A
  individual_retail: GROUP_KEYS.A,
  freelancer: GROUP_KEYS.A,
  digital_product: GROUP_KEYS.A,

  // GROUP B
  business_seller: GROUP_KEYS.B,
  private_label: GROUP_KEYS.B,
  dropshipper: GROUP_KEYS.B,

  // GROUP C
  manufacturer: GROUP_KEYS.C,
  wholesaler: GROUP_KEYS.C,
  import_export: GROUP_KEYS.C,

  // GROUP D
  professional_service: GROUP_KEYS.D,

  // GROUP E
  local_service: GROUP_KEYS.E,
  in_shop_service: GROUP_KEYS.E,

  // GROUP F
  online_service: GROUP_KEYS.F,
  agency: GROUP_KEYS.F,
  consulting_firm: GROUP_KEYS.F,
  enterprise_service: GROUP_KEYS.F
};

export const GROUP_LABELS = {
  A: 'Individual_Retail_Seller / Freelancer / Digital_Seller',
  B: 'Registered_Business_Seller',
  C: 'Manufacturer / Wholesaler / Import-Export',
  D: 'Licensed_Professional_Service_Provider',
  E: 'Local / In-Shop_Physical_Service_Provider',
  F: 'Online_Service_Provider / Agency / Consulting / Enterprise'
};

/*
  Required Fields Per Group
  These define the dynamic form behavior
*/

export const GROUP_REQUIRED_FIELDS = {
  A: [
    'legalFullName',
    'dateOfBirth',
    'nationalId',
    'residentialAddress',
    'taxClassification'
  ],

  B: [
    'businessLegalName',
    'businessRegistrationNumber',
    'gstTaxId',
    'companyType',
    'yearOfRegistration',
    'registeredBusinessAddress',
    'authorizedSignatoryName',
    'authorizedSignatoryIdProof',
    'businessContactEmail',
    'businessContactPhone'
  ],

  C: [
    'businessLegalName',
    'manufacturingLicenseNumber',
    'factoryAddress',
    'warehouseAddress',
    'gstTaxId',
    'companyType',
    'yearOfEstablishment',
    'authorizedSignatoryName',
    'factoryComplianceCertificate'
  ],

  D: [
    'legalFullName',
    'professionalLicenseNumber',
    'issuingAuthority',
    'licenseExpiryDate',
    'professionalCertificationUpload',
    'officeAddress',
    'serviceArea',
    'yearsOfExperience'
  ],

  E: [
    'shopLegalName',
    'shopAddress',
    'tradeLicenseNumber',
    'ownerName',
    'yearsInOperation',
    'serviceRadiusKm',
    'workingHours'
  ],

  F: [
    'businessLegalName',
    'businessRegistrationNumber',
    'taxId',
    'companyType',
    'registeredOfficeAddress',
    'teamSize',
    'yearsInOperation',
    'primaryServiceCategory',
    'authorizedSignatoryName'
  ]
};

/*
  Required Documents Per Group
*/

export const GROUP_DOCUMENTS = {
  A: [
    'National ID / PAN / SSN'
  ],

  B: [
    'Business Registration Certificate',
    'Authorized Signatory ID Proof'
  ],

  C: [
    'Factory Compliance Certificate',
    'Environmental Clearance',
    'Quality Certification',
    'Export License (if applicable)',
    'Import Export Code (if applicable)'
  ],

  D: [
    'Professional License',
    'Professional Certification Upload'
  ],

  E: [
    'Trade License'
  ],

  F: [
    'Business Registration Certificate'
  ]
};

/*
  Utility Functions
*/

export const normalizeCategory = (category) => {
  if (!category) return '';
  return category;
};

export const getCategoriesFromSeller = (sellerProfile) => {
  if (!sellerProfile) return [];

  // For hybrid sellers
  if (Array.isArray(sellerProfile.categories) && sellerProfile.categories.length > 0) {
    return sellerProfile.categories.map(normalizeCategory);
  }

  // Single category seller
  if (
    typeof sellerProfile.category === 'string' &&
    sellerProfile.category !== 'hybrid_seller'
  ) {
    return [normalizeCategory(sellerProfile.category)];
  }

  return [];
};

export const getActiveGroupsFromCategories = (categories = []) => {
  const groups = categories
    .map((category) => CATEGORY_TO_GROUP[category])
    .filter(Boolean);

  return Array.from(new Set(groups));
};

export const getRequiredDocumentsFromGroups = (groups = []) => {
  const docs = groups.flatMap((group) => GROUP_DOCUMENTS[group] || []);
  return Array.from(new Set(docs));
};

export const getRequiredFieldsFromGroups = (groups = []) => {
  const fields = groups.flatMap((group) => GROUP_REQUIRED_FIELDS[group] || []);
  return Array.from(new Set(fields));
};
