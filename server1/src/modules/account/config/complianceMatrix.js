import { SELLER_CATEGORIES_SET, SELLER_SUBCATEGORIES_SET, normalizeSpaceType } from '../../catalog/entities/sellerTaxonomy.js';
import { normalizeRequiredCategories, normalizeSubcategories } from '../../../shared/utils/taxonomyHelper.js';

export const ENTITY_TYPES = [
  {
    value: 'individual_sole_proprietor',
    label: 'Individual / Sole Proprietorship',
    requiresCorporateReg: false,
    corporateRegField: null,
    corporateRegLabel: null,
    corporateRegRegex: null,
    corporateRegFormatHint: null,
    corporateDocField: null,
    requiresAuthorizedSignatory: false,
    panFourthCharHint: 'P (Individual PAN)'
  },
  {
    value: 'freelancer_unregistered',
    label: 'Freelancer / Independent Professional',
    requiresCorporateReg: false,
    corporateRegField: null,
    corporateRegLabel: null,
    corporateRegRegex: null,
    corporateRegFormatHint: null,
    corporateDocField: null,
    requiresAuthorizedSignatory: false,
    panFourthCharHint: 'P (Individual PAN)'
  },
  {
    value: 'partnership_firm',
    label: 'Partnership Firm',
    requiresCorporateReg: true,
    corporateRegField: 'cinOrLlpinOrRegNumber',
    corporateRegLabel: 'Firm Registration Number (Registrar of Firms)',
    corporateRegRegex: '^[A-Za-z0-9\\/-]{4,30}$',
    corporateRegFormatHint: 'ROF Registration No. (e.g., ROF/MH/2024/1234)',
    corporateDocField: 'partnershipDeedFileUrl',
    requiresAuthorizedSignatory: true,
    panFourthCharHint: 'F (Firm PAN)'
  },
  {
    value: 'llp',
    label: 'Limited Liability Partnership (LLP)',
    requiresCorporateReg: true,
    corporateRegField: 'cinOrLlpinOrRegNumber',
    corporateRegLabel: 'LLPIN (MCA)',
    corporateRegRegex: '^[A-Z]{3}-?\\d{4}$',
    corporateRegFormatHint: 'AAA-1234 (7-char MCA LLPIN)',
    corporateDocField: 'llpAgreementOrIncorporationFileUrl',
    requiresAuthorizedSignatory: true,
    panFourthCharHint: 'F (LLP PAN)'
  },
  {
    value: 'private_limited',
    label: 'Private Limited Company (Pvt Ltd)',
    requiresCorporateReg: true,
    corporateRegField: 'cinOrLlpinOrRegNumber',
    corporateRegLabel: 'CIN (Corporate Identity Number)',
    corporateRegRegex: '^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$',
    corporateRegFormatHint: '21-char MCA CIN (e.g., U74999DL2018PTC123456)',
    corporateDocField: 'certificateOfIncorporationFileUrl',
    requiresAuthorizedSignatory: true,
    panFourthCharHint: 'C (Company PAN)'
  },
  {
    value: 'one_person_company',
    label: 'One Person Company (OPC)',
    requiresCorporateReg: true,
    corporateRegField: 'cinOrLlpinOrRegNumber',
    corporateRegLabel: 'CIN (OPC Corporate Identity Number)',
    corporateRegRegex: '^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$',
    corporateRegFormatHint: '21-char MCA CIN (OPC)',
    corporateDocField: 'certificateOfIncorporationFileUrl',
    requiresAuthorizedSignatory: true,
    panFourthCharHint: 'C (Company PAN)'
  },
  {
    value: 'public_limited',
    label: 'Public Limited Company',
    requiresCorporateReg: true,
    corporateRegField: 'cinOrLlpinOrRegNumber',
    corporateRegLabel: 'CIN (Corporate Identity Number)',
    corporateRegRegex: '^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$',
    corporateRegFormatHint: '21-char MCA CIN',
    corporateDocField: 'certificateOfIncorporationFileUrl',
    requiresAuthorizedSignatory: true,
    panFourthCharHint: 'C (Company PAN)'
  },
  {
    value: 'huf',
    label: 'Hindu Undivided Family (HUF)',
    requiresCorporateReg: false,
    corporateRegField: null,
    corporateRegLabel: null,
    corporateRegRegex: null,
    corporateRegFormatHint: null,
    corporateDocField: null,
    requiresAuthorizedSignatory: false,
    panFourthCharHint: 'H (HUF PAN)'
  },
  {
    value: 'trust_society_section8',
    label: 'Trust / Society / Section 8 Non-Profit',
    requiresCorporateReg: true,
    corporateRegField: 'cinOrLlpinOrRegNumber',
    corporateRegLabel: 'Trust Deed / Society Reg. No. / Section 8 CIN',
    corporateRegRegex: '^[A-Za-z0-9\\/-]{5,30}$',
    corporateRegFormatHint: 'Registration No. or Section 8 CIN',
    corporateDocField: 'registrationCertificateFileUrl',
    requiresAuthorizedSignatory: true,
    panFourthCharHint: 'T / A / C (Trust/AOP/Sec 8 PAN)'
  }
];

export const ENTITY_TYPE_MAP = new Map(ENTITY_TYPES.map((item) => [item.value, item]));

export const GST_STATUS_OPTIONS = [
  {
    value: 'registered',
    label: 'GST Registered (Regular)',
    instructorNote: 'Required under Sec 24(ix) CGST Act for inter-state e-commerce goods/services or >₹40L/₹20L turnover.'
  },
  {
    value: 'exempt_intrastate_ecommerce',
    label: 'Intra-State ECO Enrolment ID (Sec 23(2) / Notif. 34/2023)',
    instructorNote: 'Allowed only for small goods sellers (<₹40L turnover) supplying strictly intra-state via ECOs.'
  },
  {
    value: 'non_gst_exempt_goods_services',
    label: 'Exempt Goods / Below Services Threshold',
    instructorNote: 'Applicable only if dealing exclusively in GST-exempt items (e.g. printed books, unprocessed farm produce) or exempt service categories.'
  },
  {
    value: 'composition_ineligible_eco',
    label: 'Composition Scheme (Ineligible for Inter-State ECO Supplies)',
    instructorNote: 'Composition taxpayers cannot make inter-state taxable supplies through an e-commerce operator; switch to Regular GSTIN for marketplace selling.'
  }
];

export const JURISDICTION_CORE_PROFILES = {
  IN: {
    countryCode: 'IN',
    countryName: 'India',
    taxIdLabel: 'PAN (Permanent Account Number)',
    taxIdField: 'panNumber',
    taxIdRegex: '^[A-Z]{5}[0-9]{4}[A-Z]{1}$',
    taxIdFormatHint: 'ABCDE1234F (10-character PAN)',
    indirectTaxLabel: 'GSTIN',
    indirectTaxField: 'gstin',
    indirectTaxRegex: '^\\d{2}[A-Z]{5}\\d{4}[A-Z]{1}[A-Z\\d]{1}[Z]{1}[A-Z\\d]{1}$',
    indirectTaxFormatHint: '15-character GSTIN (e.g., 07AAAAA0000A1Z5)',
    msmeLabel: 'Udyam / MSME Registration Number',
    msmeRegex: '^UDYAM-[A-Z]{2}-\\d{2}-\\d{7}$',
    msmeFormatHint: 'UDYAM-XX-00-0000000'
  },
  US: {
    countryCode: 'US',
    countryName: 'United States',
    taxIdLabel: 'EIN / SSN-TIN',
    taxIdField: 'panNumber',
    taxIdRegex: '^\\d{2}-\\d{7}$',
    taxIdFormatHint: '12-3456789 (9-digit Federal EIN)',
    indirectTaxLabel: 'State Sales Tax Permit / Resale ID',
    indirectTaxField: 'gstin',
    indirectTaxRegex: '^[A-Za-z0-9\\/-]{5,25}$',
    indirectTaxFormatHint: 'State Sales Tax Permit ID',
    msmeLabel: 'SBA / State Business Registration ID',
    msmeRegex: '^[A-Za-z0-9\\/-]{4,30}$',
    msmeFormatHint: 'Optional SBA / State Reg ID'
  },
  UK: {
    countryCode: 'UK',
    countryName: 'United Kingdom',
    taxIdLabel: 'UTR / Companies House Number',
    taxIdField: 'panNumber',
    taxIdRegex: '^([0-9]{8}|[A-Z]{2}[0-9]{6}|\\d{10})$',
    taxIdFormatHint: '8-char Companies House No. or 10-digit UTR',
    indirectTaxLabel: 'UK VAT Registration Number',
    indirectTaxField: 'gstin',
    indirectTaxRegex: '^GB\\d{9}(\\d{3})?$',
    indirectTaxFormatHint: 'GB123456789',
    msmeLabel: 'UK Business / EORI Reference',
    msmeRegex: '^[A-Za-z0-9\\/-]{4,25}$',
    msmeFormatHint: 'Optional EORI / Local Reg ID'
  },
  AE: {
    countryCode: 'AE',
    countryName: 'United Arab Emirates',
    taxIdLabel: 'DED / Free Zone Trade License Number',
    taxIdField: 'panNumber',
    taxIdRegex: '^[A-Za-z0-9\\/-]{5,30}$',
    taxIdFormatHint: 'Trade License Number',
    indirectTaxLabel: 'UAE VAT TRN (Tax Registration Number)',
    indirectTaxField: 'gstin',
    indirectTaxRegex: '^\\d{15}$',
    indirectTaxFormatHint: '15-digit FTA TRN',
    msmeLabel: 'Chamber of Commerce Membership No.',
    msmeRegex: '^[A-Za-z0-9\\/-]{4,25}$',
    msmeFormatHint: 'Optional Chamber Reg ID'
  }
};

const ENTERPRISE_CATEGORIES = new Set([
  'manufacturer',
  'wholesaler',
  'import_export',
  'enterprise_service',
  'agency',
  'consulting_firm',
  'professional_service',
  'professional_legal_services',
  'logistics_relocation',
  'security_facility_services',
  'industrial_scientific',
  'solar_renewable_energy'
]);

const COMMERCIAL_SMB_CATEGORIES = new Set([
  'business_seller',
  'private_label',
  'dropshipper',
  'electronics_gadgets',
  'fashion_apparel',
  'home_living',
  'groceries_food',
  'food_catering_cloud_kitchen',
  'health_wellness',
  'beauty_personal_care',
  'sports_fitness',
  'automotive_parts',
  'toys_baby_products',
  'books_stationery',
  'jewelry_watches',
  'pet_supplies',
  'in_shop_service',
  'cleaning_pest_control',
  'events_wedding_services',
  'automotive_services',
  'agriculture_farming',
  'real_estate_property_services'
]);

const REPAIR_AND_EXEMPT_MICRO_TERMS = new Set([
  'mobile_repair',
  'electronics_repair',
  'tailoring_alterations',
  'tailoring_boutique',
  'repair_shop',
  'repair_maintenance',
  'handmade',
  'artisan_handicrafts',
  'handloom_textiles',
  'pottery_woodcraft',
  'handmade_jewelry_decor',
  'gi_tagged_crafts',
  'bamboo_cane_crafts',
  'local_service',
  'freelancer',
  'home_repair_maintenance',
  'creative_multimedia',
  'education_tutoring',
  'beauty_wellness_services',
  'health_fitness_services',
  'online_service',
  'tech_software_services'
]);

const CORPORATE_ESCALATION_ENTITIES = new Set([
  'private_limited',
  'public_limited',
  'one_person_company',
  'llp',
  'trust_society_section8'
]);

const MICRO_ALLOWED_ENTITY_TYPES = ['individual_sole_proprietor', 'freelancer_unregistered', 'huf'];
const ALL_ENTITY_TYPE_VALUES = ENTITY_TYPES.map((e) => e.value);
const ENTERPRISE_ORDERED_ENTITY_TYPES = [
  'private_limited',
  'llp',
  'partnership_firm',
  'one_person_company',
  'public_limited',
  'individual_sole_proprietor',
  'trust_society_section8',
  'huf',
  'freelancer_unregistered'
];

const PHYSICAL_PREMISES_CATEGORIES = new Set([
  'business_seller',
  'in_shop_service',
  'wholesaler',
  'manufacturer',
  'agriculture_farming',
  'cleaning_pest_control',
  'automotive_services',
  'logistics_relocation',
  'security_facility_services'
]);

const MUNICIPAL_REQUIRED_CATEGORIES = new Set([
  'manufacturer',
  'wholesaler',
  'in_shop_service',
  'food_catering_cloud_kitchen',
  'security_facility_services',
  'logistics_relocation'
]);

const LIGHTWEIGHT_REPAIR_SHOP_SUBCATEGORIES = new Set(['repair_shop', 'mobile_repair', 'tailoring_boutique']);

export const resolveComplianceTier = ({
  spaceType = 'goods',
  categories = [],
  subcategories = [],
  entityType,
  gstStatus
} = {}) => {
  const normalizedCategories = normalizeRequiredCategories(categories);
  const normalizedSubcategories = normalizeSubcategories(subcategories);
  const resolvedSpaceType = normalizeSpaceType(spaceType);

  let baseTier = 'individual_micro';
  let triggeredByTierRule = 'category:individual_micro';

  const enterpriseCat = normalizedCategories.find((c) => ENTERPRISE_CATEGORIES.has(c));
  const commercialCat = normalizedCategories.find((c) => COMMERCIAL_SMB_CATEGORIES.has(c));

  if (enterpriseCat) {
    baseTier = 'enterprise_regulated';
    triggeredByTierRule = `category:${enterpriseCat}`;
  } else if (commercialCat) {
    baseTier = 'commercial_smb';
    triggeredByTierRule = `category:${commercialCat}`;
  } else if (normalizedCategories.length > 0) {
    triggeredByTierRule = `category:${normalizedCategories[0]}`;
  }

  let effectiveTier = baseTier;
  if (entityType && CORPORATE_ESCALATION_ENTITIES.has(entityType)) {
    effectiveTier = 'enterprise_regulated';
    triggeredByTierRule = `${triggeredByTierRule}+entity:${entityType}`;
  } else if (entityType === 'partnership_firm' && baseTier === 'individual_micro') {
    effectiveTier = 'commercial_smb';
    triggeredByTierRule = `${triggeredByTierRule}+entity:partnership_firm`;
  }

  const defaultEntityType =
    effectiveTier === 'enterprise_regulated'
      ? 'private_limited'
      : normalizedCategories.some((c) => ['freelancer', 'creative_multimedia', 'online_service'].includes(c))
        ? 'freelancer_unregistered'
        : 'individual_sole_proprietor';

  const resolvedEntityType =
    entityType && ENTITY_TYPE_MAP.has(entityType) ? entityType : defaultEntityType;
  const entityMeta = ENTITY_TYPE_MAP.get(resolvedEntityType) || ENTITY_TYPE_MAP.get('individual_sole_proprietor');

  const isServiceOrRepairMicro =
    resolvedSpaceType === 'services' ||
    normalizedSubcategories.some((s) => REPAIR_AND_EXEMPT_MICRO_TERMS.has(s)) ||
    normalizedCategories.every((c) => REPAIR_AND_EXEMPT_MICRO_TERMS.has(c));

  let defaultGstStatus = 'registered';
  if (effectiveTier === 'individual_micro') {
    defaultGstStatus = isServiceOrRepairMicro ? 'non_gst_exempt_goods_services' : 'exempt_intrastate_ecommerce';
  } else if (
    effectiveTier === 'commercial_smb' &&
    normalizedCategories.every((c) => ['in_shop_service', 'real_estate_property_services'].includes(c))
  ) {
    defaultGstStatus = 'exempt_intrastate_ecommerce';
  }

  const effectiveGstStatus = gstStatus || defaultGstStatus;

  if (effectiveTier === 'individual_micro') {
    const requiredCoreFields = ['entityType', 'legalEntityName', 'dateOfIncorporationOrBirth', 'panNumber', 'gstStatus'];
    if (effectiveGstStatus === 'registered') requiredCoreFields.push('gstin');
    else if (effectiveGstStatus === 'exempt_intrastate_ecommerce') requiredCoreFields.push('gstEnrollmentId');

    return {
      complianceTier: 'individual_micro',
      tierLabel: 'Individual & Micro-Seller',
      tierDescription: 'Streamlined compliance tailored for solo retailers, artisans, freelancers, and small repair technicians.',
      visibleCoreSections: ['personal_tax_identity', 'gst_threshold_status'],
      allowedEntityTypes: MICRO_ALLOWED_ENTITY_TYPES,
      allowEntityUpgradeToggle: true,
      defaultEntityType,
      resolvedEntityType,
      defaultGstStatus,
      effectiveGstStatus,
      requiredCoreFields,
      optionalCoreFields: ['udyamRegistrationNumber', 'shopAndEstablishmentNumber'],
      hiddenCoreFields: [
        'tradeOrBrandName',
        'registeredOfficeAddress',
        'cinOrLlpinOrRegNumber',
        'municipalTradeLicenseNumber',
        'authorizedSignatoryName',
        'authorizedSignatoryPan',
        'authorizedSignatoryIdProofFileUrl',
        'boardResolutionFileUrl',
        'beneficialOwnerDeclared',
        'beneficialOwnerName'
      ],
      triggeredByTierRule
    };
  }

  const hiddenCorporateFields = entityMeta.requiresCorporateReg
    ? []
    : [
        'cinOrLlpinOrRegNumber',
        'authorizedSignatoryName',
        'authorizedSignatoryPan',
        'authorizedSignatoryIdProofFileUrl',
        'boardResolutionFileUrl',
        'beneficialOwnerDeclared',
        'beneficialOwnerName'
      ];

  if (effectiveTier === 'commercial_smb') {
    const visibleCoreSections = ['personal_tax_identity', 'gst_threshold_status', 'premises_trade_licenses'];
    if (entityMeta.requiresCorporateReg) {
      visibleCoreSections.push('corporate_registration', 'authorized_signatory_ubo');
    }

    const requiredCoreFields = ['entityType', 'legalEntityName', 'dateOfIncorporationOrBirth', 'panNumber', 'gstStatus'];
    if (effectiveGstStatus === 'registered') requiredCoreFields.push('gstin');
    else if (effectiveGstStatus === 'exempt_intrastate_ecommerce') requiredCoreFields.push('gstEnrollmentId');

    if (entityMeta.requiresCorporateReg) {
      requiredCoreFields.push('cinOrLlpinOrRegNumber', 'authorizedSignatoryName', 'authorizedSignatoryPan');
    }

    const optionalCoreFields = ['tradeOrBrandName', 'registeredOfficeAddress', 'udyamRegistrationNumber'];

    const isShopActRequired = normalizedCategories.some((c) => PHYSICAL_PREMISES_CATEGORIES.has(c));
    if (isShopActRequired) requiredCoreFields.push('shopAndEstablishmentNumber');
    else optionalCoreFields.push('shopAndEstablishmentNumber');

    const onlyLightweightRepairShop =
      normalizedSubcategories.length > 0 &&
      normalizedSubcategories.every((s) => LIGHTWEIGHT_REPAIR_SHOP_SUBCATEGORIES.has(s));
    const isMunicipalRequired =
      !onlyLightweightRepairShop &&
      (normalizedCategories.some((c) => MUNICIPAL_REQUIRED_CATEGORIES.has(c)) ||
        normalizedSubcategories.some((s) => ['restaurant', 'supermarket', 'cloud_kitchen'].includes(s)));

    if (isMunicipalRequired) requiredCoreFields.push('municipalTradeLicenseNumber');
    else optionalCoreFields.push('municipalTradeLicenseNumber');

    return {
      complianceTier: 'commercial_smb',
      tierLabel: 'Commercial & SMB Store',
      tierDescription: 'Standard commercial compliance for registered stores, D2C brands, food sellers, and local businesses.',
      visibleCoreSections,
      allowedEntityTypes: ALL_ENTITY_TYPE_VALUES,
      allowEntityUpgradeToggle: false,
      defaultEntityType,
      resolvedEntityType,
      defaultGstStatus,
      effectiveGstStatus,
      requiredCoreFields,
      optionalCoreFields,
      hiddenCoreFields: hiddenCorporateFields,
      triggeredByTierRule
    };
  }

  // enterprise_regulated
  const visibleCoreSections = ['personal_tax_identity', 'gst_threshold_status', 'premises_trade_licenses'];
  if (entityMeta.requiresCorporateReg) {
    visibleCoreSections.push('corporate_registration', 'authorized_signatory_ubo');
  }

  const requiredCoreFields = [
    'entityType',
    'legalEntityName',
    'dateOfIncorporationOrBirth',
    'registeredOfficeAddress',
    'panNumber',
    'gstStatus',
    'shopAndEstablishmentNumber'
  ];
  if (effectiveGstStatus === 'registered') requiredCoreFields.push('gstin');
  else if (effectiveGstStatus === 'exempt_intrastate_ecommerce') requiredCoreFields.push('gstEnrollmentId');

  if (entityMeta.requiresCorporateReg) {
    requiredCoreFields.push('cinOrLlpinOrRegNumber', 'authorizedSignatoryName', 'authorizedSignatoryPan');
  }

  const optionalCoreFields = ['tradeOrBrandName', 'udyamRegistrationNumber'];
  if (normalizedCategories.some((c) => MUNICIPAL_REQUIRED_CATEGORIES.has(c))) {
    requiredCoreFields.push('municipalTradeLicenseNumber');
  } else {
    optionalCoreFields.push('municipalTradeLicenseNumber');
  }

  return {
    complianceTier: 'enterprise_regulated',
    tierLabel: 'Enterprise & Regulated Entity',
    tierDescription: 'Full statutory, corporate, signatory, and premises compliance for companies, manufacturers, exporters, and regulated agencies.',
    visibleCoreSections,
    allowedEntityTypes: ENTERPRISE_ORDERED_ENTITY_TYPES,
    allowEntityUpgradeToggle: false,
    defaultEntityType,
    resolvedEntityType,
    defaultGstStatus,
    effectiveGstStatus,
    requiredCoreFields,
    optionalCoreFields,
    hiddenCoreFields: hiddenCorporateFields,
    triggeredByTierRule
  };
};

export const getCoreComplianceFields = ({
  countryCode = 'IN',
  entityType = 'individual_sole_proprietor',
  gstStatus = 'registered',
  tierProfile = null
} = {}) => {
  const jp = JURISDICTION_CORE_PROFILES[countryCode] || JURISDICTION_CORE_PROFILES.IN;
  const entityMeta = ENTITY_TYPE_MAP.get(entityType) || ENTITY_TYPE_MAP.get('individual_sole_proprietor');
  const isIndia = jp.countryCode === 'IN';
  const allowedEntitySet = tierProfile?.allowedEntityTypes ? new Set(tierProfile.allowedEntityTypes) : null;
  const entityOptionsSource = allowedEntitySet
    ? (tierProfile.allowedEntityTypes
        .map((val) => ENTITY_TYPE_MAP.get(val))
        .filter(Boolean))
    : ENTITY_TYPES;

  const fields = [
    {
      key: 'entityType',
      section: 'personal_tax_identity',
      label: 'Business Entity Type',
      fieldType: 'select',
      required: true,
      options: entityOptionsSource.map((e) => ({ value: e.value, label: e.label })),
      authority: isIndia ? 'MCA / Income Tax Act' : jp.countryName,
      instructorSummary: `Determines statutory registration IDs, tax prefixes (${entityMeta.panFourthCharHint}), and authorized signatory requirements.`
    },
    {
      key: 'legalEntityName',
      section: 'personal_tax_identity',
      label: tierProfile?.complianceTier === 'individual_micro' ? 'Full Legal Name (As per PAN)' : 'Legal Entity Name (As per PAN / COI)',
      fieldType: 'text',
      required: true,
      formatHint: 'Exact registered name on tax/incorporation records (distinct from storefront shop_name)',
      authority: jp.countryName,
      instructorSummary: 'Official legal entity name appearing on tax invoices, TDS certificates, and regulatory filings.'
    },
    {
      key: 'tradeOrBrandName',
      section: 'personal_tax_identity',
      label: 'Trade / DBA Brand Name',
      fieldType: 'text',
      required: false,
      formatHint: 'Optional if different from Legal Entity Name',
      authority: 'Trade Practice',
      instructorSummary: 'Commercial name used on customer receipts and packaging.'
    },
    {
      key: 'dateOfIncorporationOrBirth',
      section: 'personal_tax_identity',
      label: entityMeta.requiresCorporateReg ? 'Date of Incorporation' : 'Date of Birth (Proprietor)',
      fieldType: 'date',
      required: true,
      authority: isIndia ? 'MCA / CBDT' : jp.countryName,
      instructorSummary: 'Required for KYC verification and statutory tax filings.'
    },
    {
      key: 'registeredOfficeAddress',
      section: 'corporate_registration',
      label: 'Registered Office / Statutory Address',
      fieldType: 'textarea',
      required: false,
      formatHint: 'Official address on GST / MCA / Trade License records',
      authority: isIndia ? 'MCA / GST Council' : jp.countryName,
      instructorSummary: 'Leave synced with Business Address if operating from the same statutory address.'
    },
    {
      key: 'panNumber',
      section: 'personal_tax_identity',
      label: jp.taxIdLabel,
      fieldType: 'text',
      required: true,
      regex: jp.taxIdRegex,
      formatHint: jp.taxIdFormatHint,
      docField: 'panCardFileUrl',
      authority: isIndia ? 'Income Tax Department (CBDT)' : jp.countryName,
      instructorSummary: isIndia
        ? 'Mandatory under Income Tax Act, 1961 (Sec 139A) & Sec 194-O e-commerce TDS (higher 5% TDS applies without valid PAN).'
        : `Primary federal/jurisdiction tax identifier for ${jp.countryName}.`
    }
  ];

  if (isIndia) {
    fields.push({
      key: 'gstStatus',
      section: 'gst_threshold_status',
      label: 'GST Compliance Status',
      fieldType: 'select',
      required: true,
      options: GST_STATUS_OPTIONS,
      authority: 'GST Council / CBIC',
      instructorSummary: 'Under Sec 24(ix) CGST Act, e-commerce goods sellers normally require GSTIN unless using Sec 23(2) intra-state enrolment (<₹40L), while small local service/repair providers below ₹20L turnover are exempt.'
    });

    if (gstStatus === 'registered') {
      fields.push({
        key: 'gstin',
        section: 'gst_threshold_status',
        label: jp.indirectTaxLabel,
        fieldType: 'text',
        required: true,
        regex: jp.indirectTaxRegex,
        formatHint: jp.indirectTaxFormatHint,
        docField: 'gstCertificateFileUrl',
        authority: 'GST Council / CBIC',
        instructorSummary: 'Compulsory for inter-state e-commerce supply, B2B invoicing, and Sec 52 TCS reconciliation.'
      });
    } else if (gstStatus === 'exempt_intrastate_ecommerce') {
      fields.push({
        key: 'gstEnrollmentId',
        section: 'gst_threshold_status',
        label: 'GST Portal Enrolment ID (Sec 23(2) / Notif. 34/2023)',
        fieldType: 'text',
        required: true,
        regex: '^[A-Za-z0-9\\/-]{8,25}$',
        formatHint: '15-char GST Common Portal Enrolment ID',
        authority: 'GST Council / CBIC',
        instructorSummary: 'Valid ONLY for intra-state goods supply below ₹40L aggregate turnover; must upgrade to full GSTIN before any inter-state order.'
      });
    }
  } else {
    fields.push({
      key: 'gstin',
      section: 'gst_threshold_status',
      label: jp.indirectTaxLabel,
      fieldType: 'text',
      required: false,
      regex: jp.indirectTaxRegex,
      formatHint: jp.indirectTaxFormatHint,
      docField: 'gstCertificateFileUrl',
      authority: jp.countryName,
      instructorSummary: `Indirect tax / sales tax registration for ${jp.countryName}.`
    });
  }

  if (entityMeta.requiresCorporateReg && entityMeta.corporateRegField) {
    fields.push({
      key: entityMeta.corporateRegField,
      section: 'corporate_registration',
      label: entityMeta.corporateRegLabel,
      fieldType: 'text',
      required: true,
      regex: entityMeta.corporateRegRegex,
      formatHint: entityMeta.corporateRegFormatHint,
      docField: entityMeta.corporateDocField,
      authority: isIndia ? 'Ministry of Corporate Affairs (MCA) / ROF' : jp.countryName,
      instructorSummary: `Mandatory corporate registration proof for ${entityMeta.label}.`
    });
  }

  fields.push(
    {
      key: 'udyamRegistrationNumber',
      section: 'premises_trade_licenses',
      label: jp.msmeLabel,
      fieldType: 'text',
      required: false,
      regex: jp.msmeRegex,
      formatHint: jp.msmeFormatHint,
      docField: 'udyamCertificateFileUrl',
      authority: isIndia ? 'Ministry of MSME' : jp.countryName,
      instructorSummary: 'Recommended for micro/small/medium enterprises; unlocks priority credit and MSME delayed-payment protection.'
    },
    {
      key: 'shopAndEstablishmentNumber',
      section: 'premises_trade_licenses',
      label: tierProfile?.complianceTier === 'individual_micro'
        ? 'Shop & Establishment (Gumasta) — Optional'
        : 'Shop & Establishment Registration (Gumasta / Labour Act)',
      fieldType: 'text',
      required: false,
      regex: '^[A-Za-z0-9\\/-]{4,35}$',
      formatHint: 'State Labour Dept Registration No.',
      docField: 'shopActCertificateFileUrl',
      authority: 'State Labour Department',
      instructorSummary: tierProfile?.complianceTier === 'individual_micro'
        ? 'Only needed if you rent a dedicated commercial shop or hire staff.'
        : 'Required for physical offices/shops/warehouses and businesses employing staff; renew 30 days before state expiry.'
    },
    {
      key: 'municipalTradeLicenseNumber',
      section: 'premises_trade_licenses',
      label: 'Municipal Trade License Number',
      fieldType: 'text',
      required: false,
      regex: '^[A-Za-z0-9\\/-]{4,35}$',
      formatHint: 'Municipal Corporation Trade License No.',
      docField: 'tradeLicenseFileUrl',
      authority: 'Local Municipal Corporation',
      instructorSummary: 'Mandatory annual license for physical stores, restaurants, salons, warehouses, and workshops.'
    }
  );

  if (entityMeta.requiresAuthorizedSignatory) {
    fields.push(
      {
        key: 'authorizedSignatoryName',
        section: 'authorized_signatory_ubo',
        label: 'Authorized Signatory Full Name',
        fieldType: 'text',
        required: true,
        authority: 'PMLA / RBI KYC Norms',
        instructorSummary: 'Director / Designated Partner / Partner authorized via Board Resolution or Letter of Authorization.'
      },
      {
        key: 'authorizedSignatoryPan',
        section: 'authorized_signatory_ubo',
        label: 'Authorized Signatory PAN / Tax ID',
        fieldType: 'text',
        required: isIndia,
        regex: jp.taxIdRegex,
        formatHint: jp.taxIdFormatHint,
        docField: 'authorizedSignatoryIdProofFileUrl',
        authority: 'PMLA / RBI KYC Norms',
        instructorSummary: 'Mandatory identity verification for the entity signatory and beneficial owner (>10%/25% ownership).'
      }
    );
  }

  if (!tierProfile) {
    return fields;
  }

  const hiddenSet = new Set(tierProfile.hiddenCoreFields || []);
  const requiredSet = new Set(tierProfile.requiredCoreFields || []);
  const optionalSet = new Set(tierProfile.optionalCoreFields || []);

  return fields
    .filter((field) => !hiddenSet.has(field.key))
    .map((field) => {
      const isRequired = requiredSet.has(field.key) ? true : optionalSet.has(field.key) ? false : Boolean(field.required);
      const isOptionalDrawer = tierProfile.complianceTier === 'individual_micro' && optionalSet.has(field.key);
      return {
        ...field,
        required: isRequired,
        isOptionalDrawer
      };
    });
};

export const COMPLIANCE_REGISTRY = {
  FSSAI_LICENSE: {
    code: 'FSSAI_LICENSE',
    title: 'FSSAI Food Business License / Registration (FoSCoS)',
    authority: 'Food Safety and Standards Authority of India (FSS Act, 2006 & Apr 2026 Amendment)',
    categoryGroup: 'food_safety',
    numberField: 'fssaiNumber',
    regex: '^\\d{14}$',
    formatHint: '14-digit FoSCoS License/Registration No.',
    expiryRequired: true,
    renewalCycle: 'Perpetual w/ annual return (post-Apr 2026) or 1–5 yrs (renew >=30 days prior)',
    docField: 'fssaiCertificateFileUrl',
    instructorSummary: 'Mandatory for food, beverage, nutraceutical, and catering businesses. E-commerce FBOs, food importers, and nutraceuticals require a Central License regardless of turnover; caterers start at State License minimum.',
    thresholdOrExemption: 'Post-Apr 2026: Basic <= ₹1.5 Cr, State ₹1.5–50 Cr, Central > ₹50 Cr (or mandatory Central for e-com FBOs/nutraceuticals).'
  },
  LEGAL_METRIC_LMPC: {
    code: 'LEGAL_METRIC_LMPC',
    title: 'Legal Metrology Packaged Commodities Registration (LMPC Rule 27)',
    authority: 'Department of Consumer Affairs — Legal Metrology Division (PCR, 2011)',
    categoryGroup: 'packaging_metrology',
    numberField: 'lmpcRegistrationNumber',
    regex: '^[A-Za-z0-9\\/-]{6,30}$',
    formatHint: 'LMPC Rule 27 Registration No.',
    expiryRequired: false,
    renewalCycle: 'Periodic online confirmation',
    docField: 'lmpcCertificateFileUrl',
    instructorSummary: 'Mandatory for Manufacturers, Packers, and Importers of pre-packaged retail goods sold online; Rule 6 requires MRP, net quantity, mfg/import date, and consumer-care info.',
    thresholdOrExemption: 'Exempt for loose unpackaged items or industrial institutional packs >25 kg/L.'
  },
  IEC_DGFT: {
    code: 'IEC_DGFT',
    title: 'Importer-Exporter Code (IEC)',
    authority: 'Directorate General of Foreign Trade (DGFT), Ministry of Commerce',
    categoryGroup: 'trade_customs',
    numberField: 'iecNumber',
    regex: '^[A-Z]{5}[0-9]{4}[A-Z]{1}$',
    formatHint: '10-char PAN-based IEC (e.g., ABCDE1234F)',
    expiryRequired: false,
    renewalCycle: 'Lifetime; mandatory annual DGFT portal update every April–June',
    docField: 'iecCertificateFileUrl',
    instructorSummary: 'Mandatory before any commercial import, export, or customs clearance. Deactivates automatically if annual April–June DGFT confirmation is missed.',
    thresholdOrExemption: 'Mandatory for all commercial cross-border goods trade.'
  },
  AD_CODE_ICEGATE: {
    code: 'AD_CODE_ICEGATE',
    title: 'Authorized Dealer (AD) Code — ICEGATE Port Registration',
    authority: 'RBI-Authorized Dealer Bank & Indian Customs (ICEGATE)',
    categoryGroup: 'trade_customs',
    numberField: 'adCode',
    regex: '^[A-Za-z0-9\\/-]{7,18}$',
    formatHint: '7–14 char Bank AD Code + Port',
    expiryRequired: false,
    renewalCycle: 'Tied to bank account & customs port',
    docField: 'adCodeLetterFileUrl',
    instructorSummary: 'Mandatory for exporters to clear shipping bills on ICEGATE and receive export remittances/duty drawbacks.',
    thresholdOrExemption: 'Required per export port.'
  },
  RCMC_EPC: {
    code: 'RCMC_EPC',
    title: 'Registration-Cum-Membership Certificate (RCMC / Commodity Board)',
    authority: 'Export Promotion Councils / FIEO / Tea & Spices Boards',
    categoryGroup: 'trade_customs',
    numberField: 'rcmcNumber',
    regex: '^[A-Za-z0-9\\/-]{5,30}$',
    formatHint: 'EPC / FIEO / Commodity Board Certificate No.',
    expiryRequired: true,
    renewalCycle: '5 financial years',
    docField: 'rcmcCertificateFileUrl',
    instructorSummary: 'Required to claim Foreign Trade Policy benefits (RoDTEP) or export notified commodities (tea, spices, coffee, handicrafts).',
    thresholdOrExemption: 'Recommended for exporters; mandatory for restricted/board-regulated commodities.'
  },
  BIS_CRS_ELECTRONICS: {
    code: 'BIS_CRS_ELECTRONICS',
    title: 'BIS CRS Registration (Compulsory Registration Scheme — Electronics/IT)',
    authority: 'Bureau of Indian Standards (BIS Act, 2016) & MeitY',
    categoryGroup: 'product_standards',
    numberField: 'bisCrsRegistrationNumber',
    regex: '^R-\\d{6,8}$',
    formatHint: 'R-XXXXXXXX',
    expiryRequired: true,
    renewalCycle: '2–5 years',
    docField: 'bisCrsCertificateFileUrl',
    instructorSummary: 'Legally mandatory under MeitY Compulsory Registration Orders for smartphones, laptops, power adapters, power banks, smartwatches, LED lights, CCTV, and wireless audio.',
    thresholdOrExemption: 'Zero exemption for notified CRO categories sold in India.'
  },
  BIS_ISI_QCO: {
    code: 'BIS_ISI_QCO',
    title: 'BIS ISI Mark / Quality Control Order (QCO) License',
    authority: 'Bureau of Indian Standards (BIS Scheme-I) & DPIIT/Ministries',
    categoryGroup: 'product_standards',
    numberField: 'bisIsiLicenseNumber',
    regex: '^CM\\/L-\\d{7,10}$',
    formatHint: 'CM/L-XXXXXXXXXX',
    expiryRequired: true,
    renewalCycle: '1–2 years',
    docField: 'bisIsiCertificateFileUrl',
    instructorSummary: 'Mandatory for QCO-notified products: Toys (IS 9873), Two-Wheeler Helmets (IS 4151), Industrial PPE/Safety Helmets (IS 2925), Footwear, Furniture, Cookware (IS 5522/6911), and Electrical Switchgear/Cables.',
    thresholdOrExemption: 'Selling non-ISI QCO-covered goods carries seizure and criminal liability.'
  },
  BEE_STAR_LABEL: {
    code: 'BEE_STAR_LABEL',
    title: 'BEE Star Energy Efficiency Label Permit',
    authority: 'Bureau of Energy Efficiency (Ministry of Power)',
    categoryGroup: 'product_standards',
    numberField: 'beeRegistrationId',
    regex: '^BEE\\/[A-Za-z0-9\\/-]{4,25}$',
    formatHint: 'BEE/XXXX/XXXXXX',
    expiryRequired: true,
    renewalCycle: 'Per BEE Star Table revision',
    docField: 'beeCertificateFileUrl',
    instructorSummary: 'Mandatory energy efficiency labeling for notified appliances, LED lamps, displays, ACs, refrigerators, and fans.',
    thresholdOrExemption: 'Applies to manufacturers/importers/brand owners of notified appliances.'
  },
  BIS_HALLMARK_HUID: {
    code: 'BIS_HALLMARK_HUID',
    title: 'BIS Hallmarking Jeweller Registration & HUID Compliance',
    authority: 'Bureau of Indian Standards (Hallmarking Regulations, 2018)',
    categoryGroup: 'product_standards',
    numberField: 'bisHallmarkLicenseNumber',
    regex: '^[A-Za-z0-9\\/-]{6,25}$',
    formatHint: 'BIS Jeweller Reg. No. + 6-char HUID',
    expiryRequired: true,
    renewalCycle: '1–5 years',
    docField: 'bisHallmarkCertificateFileUrl',
    instructorSummary: 'Mandatory for selling hallmarked gold jewelry/bullion coins in notified districts; each article requires a unique 6-char HUID.',
    thresholdOrExemption: 'Exemptions: items under 2g, export-only, or specified kundan/polki/jadau articles.'
  },
  CDSCO_DRUG_RETAIL_WHOLESALE: {
    code: 'CDSCO_DRUG_RETAIL_WHOLESALE',
    title: 'Drug Sale / Wholesale License (Form 20 / 21 / 20B / 21B)',
    authority: 'State Drug Licensing Authority (Drugs & Cosmetics Act, 1940)',
    categoryGroup: 'healthcare_pharma',
    numberField: 'drugLicenseNumber',
    regex: '^[A-Za-z0-9\\/-]{5,30}$',
    formatHint: 'Form 20 / 21 / 20B / 21B License No.',
    expiryRequired: true,
    renewalCycle: '5 years retention fee',
    docField: 'drugLicenseFileUrl',
    instructorSummary: 'Mandatory to stock or sell regulated drugs/formulations with a registered Pharmacist.',
    thresholdOrExemption: 'No exemption for scheduled/allopathic drugs.'
  },
  CDSCO_MEDICAL_DEVICE: {
    code: 'CDSCO_MEDICAL_DEVICE',
    title: 'CDSCO Medical Device Registration / License (Form MD-42 / MD-5 / MD-15)',
    authority: 'CDSCO / State Licensing Authority (Medical Devices Rules, 2017)',
    categoryGroup: 'healthcare_pharma',
    numberField: 'cdscoDeviceLicenseNumber',
    regex: '^[A-Za-z0-9\\/-]{5,30}$',
    formatHint: 'MD-42 (Sale) / MD-5/6/9 (Mfg) / MD-15 (Import)',
    expiryRequired: true,
    renewalCycle: '5 years retention fee',
    docField: 'cdscoDeviceCertificateFileUrl',
    instructorSummary: 'Mandatory Form MD-42 registration to sell/distribute Class A–D medical devices (BP monitors, glucometers, thermometers, oximeters, nebulizers).',
    thresholdOrExemption: 'Mandatory for all notified medical devices.'
  },
  CDSCO_COSMETICS: {
    code: 'CDSCO_COSMETICS',
    title: 'CDSCO Cosmetics Manufacturing / Import Registration (COS-8 / COS-2)',
    authority: 'CDSCO / State Drug Controller (Cosmetics Rules, 2020)',
    categoryGroup: 'healthcare_pharma',
    numberField: 'cosmeticsLicenseNumber',
    regex: '^[A-Za-z0-9\\/-]{5,30}$',
    formatHint: 'Form COS-2 (Import) / COS-8 (Mfg) / Brand Auth Ref',
    expiryRequired: true,
    renewalCycle: '5 years',
    docField: 'cosmeticsCertificateFileUrl',
    instructorSummary: 'Mandatory for manufacturers (COS-8) and importers (COS-2) of skincare, haircare, makeup, and fragrances. Authorized domestic resellers may upload brand authorization + supplier COS ref.',
    thresholdOrExemption: 'Pure domestic resellers of already-registered Indian brands supply Brand Authorization NOC.'
  },
  AYUSH_LICENSE_GMP: {
    code: 'AYUSH_LICENSE_GMP',
    title: 'AYUSH Manufacturing License & Schedule T GMP (Form 25-D)',
    authority: 'State AYUSH Department / Ministry of AYUSH',
    categoryGroup: 'healthcare_pharma',
    numberField: 'ayushLicenseNumber',
    regex: '^[A-Za-z0-9\\/-]{5,30}$',
    formatHint: 'Form 25-D / Schedule T GMP License No.',
    expiryRequired: true,
    renewalCycle: '5 years / State perpetual retention',
    docField: 'ayushCertificateFileUrl',
    instructorSummary: 'Mandatory for Ayurvedic, Siddha, and Unani formulations; resellers provide authorized supplier Form 25-D reference.',
    thresholdOrExemption: 'Mandatory for ASU medicines.'
  },
  CPCB_EPR_PLASTIC_EWASTE: {
    code: 'CPCB_EPR_PLASTIC_EWASTE',
    title: 'CPCB Extended Producer Responsibility (EPR — Plastic / E-Waste)',
    authority: 'Central Pollution Control Board (CPCB)',
    categoryGroup: 'environment_safety',
    numberField: 'eprRegistrationNumber',
    regex: '^[A-Za-z0-9\\/-]{6,35}$',
    formatHint: 'CPCB EPR Portal Registration No.',
    expiryRequired: false,
    renewalCycle: 'Annual return due by June 30',
    docField: 'eprCertificateFileUrl',
    instructorSummary: 'Mandatory for Producers, Importers & Brand Owners (PIBOs) placing plastic packaging or electrical/electronic equipment on the market.',
    thresholdOrExemption: 'Micro/small entities may qualify for simplified CPCB reporting per PWM amendments.'
  },
  FACTORY_AND_POLLUTION_NOC: {
    code: 'FACTORY_AND_POLLUTION_NOC',
    title: 'Factory License, SPCB Consent (CTE/CTO) & Fire Safety NOC',
    authority: 'State DISH / State Pollution Control Board / State Fire Services',
    categoryGroup: 'environment_safety',
    numberField: 'factoryOrSpcbLicenseNumber',
    regex: '^[A-Za-z0-9\\/-]{4,35}$',
    formatHint: 'Factory License / SPCB CTE-CTO / Fire NOC No.',
    expiryRequired: true,
    renewalCycle: '1–5 years',
    docField: 'factoryLicenseFileUrl',
    instructorSummary: 'Factory License mandatory at 10+ workers (with power) or 20+ (without power). SPCB CTE/CTO required for Red/Orange/Green industrial/wash emissions; Fire NOC required for commercial kitchens, warehouses, factories, and salons.',
    thresholdOrExemption: 'White-category non-polluting units require SPCB intimation only.'
  },
  CIBRC_PEST_CONTROL: {
    code: 'CIBRC_PEST_CONTROL',
    title: 'Pest Control Operator (PCO) License',
    authority: 'CIBRC & State Dept of Agriculture (Insecticides Act, 1968)',
    categoryGroup: 'specialized_services',
    numberField: 'pestControlLicenseNumber',
    regex: '^[A-Za-z0-9\\/-]{5,30}$',
    formatHint: 'State Agriculture Dept PCO License No.',
    expiryRequired: true,
    renewalCycle: '1–5 years',
    docField: 'pestControlLicenseFileUrl',
    instructorSummary: 'Mandatory for commercial pest control operators storing or applying restricted insecticides or fumigants, plus certified operator training.',
    thresholdOrExemption: 'Zero exemption for chemical pest control services.'
  },
  CEA_ELECTRICAL_CONTRACTOR: {
    code: 'CEA_ELECTRICAL_CONTRACTOR',
    title: 'Electrical Contractor / Wireman License',
    authority: 'State Electrical Inspectorate / CEA Regulations (Electricity Act, 2003)',
    categoryGroup: 'specialized_services',
    numberField: 'electricalContractorLicenseNumber',
    regex: '^[A-Za-z0-9\\/-]{4,30}$',
    formatHint: 'State Electrical Inspectorate License / Permit No.',
    expiryRequired: true,
    renewalCycle: '1–5 years',
    docField: 'electricalLicenseFileUrl',
    instructorSummary: 'Mandatory for electrical wiring, switchgear, HVAC power, and solar rooftop installation contractors; solo technicians need Wireman Permit.',
    thresholdOrExemption: 'Mandatory for live electrical & solar grid-tie work.'
  },
  STATUTORY_PROFESSIONAL_REG: {
    code: 'STATUTORY_PROFESSIONAL_REG',
    title: 'Statutory Professional Council Enrollment (BCI / ICAI / COA / NMC / NCAHP / RCI)',
    authority: 'Bar Council / ICAI / ICSI / COA / NMC / NCAHP / RCI / State Nursing Council',
    categoryGroup: 'professional_council',
    numberField: 'professionalRegNumber',
    regex: '^[A-Za-z0-9\\/-]{4,30}$',
    formatHint: 'Council Enrollment / MRN / CoP / CRR No.',
    expiryRequired: true,
    renewalCycle: 'Per Council CoP / Renewal Cycle',
    docField: 'professionalCertFileUrl',
    instructorSummary: 'Mandatory active statutory enrollment for Advocates (BCI), CAs (ICAI 6-digit MRN), Architects (COA CA/YYYY/XXXXX), Doctors (NMC), Allied Health/Physio/Dietitians (NCAHP), Clinical Psychologists (RCI CRR), and Nurses.',
    thresholdOrExemption: 'Illegal to practice regulated professions without active council registration.'
  },
  TRANSPORT_CARRIAGE_RTO: {
    code: 'TRANSPORT_CARRIAGE_RTO',
    title: 'Carriage by Road Registration & RTO Commercial Vehicle Permit',
    authority: 'MoRTH / State RTO (Carriage by Road Act, 2007 & Motor Vehicles Act)',
    categoryGroup: 'logistics_transport',
    numberField: 'carriageRegistrationOrPermitNumber',
    regex: '^[A-Za-z0-9\\/-]{5,30}$',
    formatHint: 'Carriage by Road Reg / Commercial Permit No.',
    expiryRequired: true,
    renewalCycle: 'Per Permit & Fitness Validity',
    docField: 'transportPermitFileUrl',
    instructorSummary: 'Mandatory for common carriers, freight forwarders, towing operators, and packers & movers issuing consignment notes and operating commercial goods vehicles.',
    thresholdOrExemption: 'Includes mandatory commercial fitness & carrier liability insurance.'
  },
  DOT_OSP_TELECOM: {
    code: 'DOT_OSP_TELECOM',
    title: 'DoT OSP (Other Service Provider) Registration',
    authority: 'Department of Telecommunications (DoT)',
    categoryGroup: 'telecom_it',
    numberField: 'dotOspRegistrationNumber',
    regex: '^[A-Za-z0-9\\/-]{5,30}$',
    formatHint: 'DoT OSP Registration No.',
    expiryRequired: false,
    renewalCycle: 'Periodic compliance intimation',
    docField: 'dotOspFileUrl',
    instructorSummary: 'Required for BPOs and call centers using telecom resources for external voice/data interaction.',
    thresholdOrExemption: 'Pure software development & non-voice back-office units are exempt under liberalized OSP guidelines.'
  },
  IP_TRADEMARK_COPYRIGHT: {
    code: 'IP_TRADEMARK_COPYRIGHT',
    title: 'Trademark / Copyright Registration (IP India)',
    authority: 'CGPDTM / IP India (Trade Marks Act, 1999; Copyright Act, 1957)',
    categoryGroup: 'intellectual_property',
    numberField: 'trademarkOrCopyrightNumber',
    regex: '^[A-Za-z0-9\\/-]{5,25}$',
    formatHint: 'IP India Application / Registration No.',
    expiryRequired: true,
    renewalCycle: '10 years (Trademark)',
    docField: 'ipCertificateFileUrl',
    instructorSummary: 'Protects Private Label, D2C brands, software, courses, and creative IP against counterfeiting and takedown disputes.',
    thresholdOrExemption: 'Recommended for brand owners & digital creators.'
  },
  IPRS_PPL_MUSIC_LICENSE: {
    code: 'IPRS_PPL_MUSIC_LICENSE',
    title: 'IPRS & PPL Public Performance Music License',
    authority: 'IPRS / PPL India (Copyright Act, 1957)',
    categoryGroup: 'intellectual_property',
    numberField: 'musicLicenseNumber',
    regex: '^[A-Za-z0-9\\/-]{4,30}$',
    formatHint: 'IPRS / PPL / Novex License No.',
    expiryRequired: true,
    renewalCycle: 'Annual or per-event',
    docField: 'musicLicenseFileUrl',
    instructorSummary: 'Mandatory for DJs, event planners, restaurants, and studios playing commercial copyrighted music in public or commercial events.',
    thresholdOrExemption: 'Required unless using 100% royalty-free / original music.'
  },
  DATA_SECURITY_PRIVACY: {
    code: 'DATA_SECURITY_PRIVACY',
    title: 'DPDP Act 2023 Readiness & Information Security (ISO 27001 / SOC 2 / PCI-DSS)',
    authority: 'MeitY (DPDP Act, 2023 & CERT-In Directions) / ISO / AICPA',
    categoryGroup: 'telecom_it',
    numberField: 'iso27001OrSoc2CertNumber',
    regex: '^[A-Za-z0-9\\/-]{4,35}$',
    formatHint: 'ISO 27001 / SOC 2 Cert No. or DPDP-DECLARED',
    expiryRequired: true,
    renewalCycle: 'Annual surveillance / 3-yr ISO cycle',
    docField: 'securityAttestationFileUrl',
    instructorSummary: 'DPDP Act 2023 notice/consent/breach-readiness (with penalties up to ₹250 Cr) applies to online/tech/health/enterprise/logistics sellers processing personal data. ISO 27001/SOC 2 recommended for SaaS/cloud/BPO; PCI-DSS mandatory if handling raw card data.',
    thresholdOrExemption: 'All digital & personal-data handlers must maintain DPDP readiness.'
  },
  COACHING_EDUCATION_REG: {
    code: 'COACHING_EDUCATION_REG',
    title: 'Coaching Center Registration (MoE Guidelines 2024)',
    authority: 'State / Local Education Authority (Ministry of Education Guidelines, Jan 2024)',
    categoryGroup: 'education_compliance',
    numberField: 'coachingRegistrationNumber',
    regex: '^[A-Za-z0-9\\/-]{4,30}$',
    formatHint: 'State Coaching Authority Reg. No.',
    expiryRequired: true,
    renewalCycle: 'Per State Coaching Rules',
    docField: 'coachingCertFileUrl',
    instructorSummary: 'Mandatory for competitive-exam & coaching centers: prohibits enrolling students <16 yrs or pre-Class 10, bans misleading rank guarantees, and mandates Fire/Building NOC + 10-day pro-rata refund policy.',
    thresholdOrExemption: 'Individual informal home tutors (<50 students without coaching entity) follow state-specific exemptions.'
  },
  BRAND_AUTHORIZATION_NOC: {
    code: 'BRAND_AUTHORIZATION_NOC',
    title: 'Authorized Brand / Distributor Authorization Letter (NOC)',
    authority: 'Principal Brand Owner / OEM',
    categoryGroup: 'commercial_authorization',
    numberField: 'brandAuthorizationRef',
    regex: '^[A-Za-z0-9\\/-]{3,35}$',
    formatHint: 'Authorization Letter / Agreement Ref',
    expiryRequired: true,
    renewalCycle: 'Per agreement term',
    docField: 'brandAuthorizationFileUrl',
    instructorSummary: 'Protects authorized brand stores, regional/national distributors, and OEM/white-label sellers against trademark infringement claims.',
    thresholdOrExemption: 'Required for branded resellers & franchise stores.'
  },
  NPOP_ORGANIC_CERTIFICATION: {
    code: 'NPOP_ORGANIC_CERTIFICATION',
    title: 'NPOP / PGS-India Organic & Jaivik Bharat Certification',
    authority: 'APEDA (NPOP) / Ministry of Agriculture (PGS-India) / FSSAI',
    categoryGroup: 'food_safety',
    numberField: 'organicCertificationNumber',
    regex: '^[A-Za-z0-9\\/-]{5,35}$',
    formatHint: 'NPOP / PGS-India Scope Certificate No.',
    expiryRequired: true,
    renewalCycle: 'Annual inspection',
    docField: 'organicCertificateFileUrl',
    instructorSummary: 'Legally mandatory under FSSAI Organic Food Regulations to market or label products as "Organic" with the Jaivik Bharat logo.',
    thresholdOrExemption: 'Required whenever "Organic" claim is used.'
  },
  SEBI_INVESTMENT_ADVISER: {
    code: 'SEBI_INVESTMENT_ADVISER',
    title: 'SEBI Investment Adviser (IA) / Research Analyst (RA) Registration',
    authority: 'Securities and Exchange Board of India (SEBI)',
    categoryGroup: 'professional_council',
    numberField: 'sebiRegistrationNumber',
    regex: '^IN[A-Z]{1,2}\\d{9}$',
    formatHint: 'INA000000000 / INH000000000',
    expiryRequired: false,
    renewalCycle: 'Perpetual subject to 5-yr fee',
    docField: 'sebiCertificateFileUrl',
    instructorSummary: 'Mandatory under SEBI (Investment Advisers) Regulations to offer paid securities, mutual-fund, or stock investment advice.',
    thresholdOrExemption: 'Not required for general accounting/tax compliance (ICAI applies there).'
  },
  DGCA_DRONE_UIN: {
    code: 'DGCA_DRONE_UIN',
    title: 'DGCA Drone UIN & Remote Pilot Certificate (RPC)',
    authority: 'Directorate General of Civil Aviation (Drone Rules, 2021)',
    categoryGroup: 'specialized_services',
    numberField: 'dgcaDroneUinNumber',
    regex: '^[A-Za-z0-9\\/-]{5,30}$',
    formatHint: 'DigitalSky UIN / RPC Number',
    expiryRequired: true,
    renewalCycle: '10 years (RPC)',
    docField: 'dgcaCertificateFileUrl',
    instructorSummary: 'Mandatory for commercial aerial drone photography/videography.',
    thresholdOrExemption: 'Required only if operating UAS/drones.'
  },
  PSARA_EMIGRATION_RA: {
    code: 'PSARA_EMIGRATION_RA',
    title: 'MEA Recruiting Agent (RA) / PSARA / Manpower Compliance',
    authority: 'Ministry of External Affairs / State Home Dept',
    categoryGroup: 'specialized_services',
    numberField: 'recruitmentLicenseNumber',
    regex: '^[A-Za-z0-9\\/-]{5,30}$',
    formatHint: 'MEA RA License / PSARA / Labour Reg No.',
    expiryRequired: true,
    renewalCycle: '5 years',
    docField: 'recruitmentLicenseFileUrl',
    instructorSummary: 'Mandatory MEA Registration under Emigration Act, 1983 for overseas recruitment agencies; domestic agencies maintain EPFO/ESIC & Shop Act.',
    thresholdOrExemption: 'MEA RA required for overseas placement.'
  },
  SHOP_AND_ESTABLISHMENT: {
    code: 'SHOP_AND_ESTABLISHMENT',
    title: 'Shop & Establishment Act Registration',
    authority: 'State Labour Department',
    categoryGroup: 'baseline_local',
    numberField: 'shopAndEstablishmentNumber',
    regex: '^[A-Za-z0-9\\/-]{4,35}$',
    formatHint: 'State Shop Act / Gumasta Reg. No.',
    expiryRequired: true,
    renewalCycle: '1–5 yrs (lifetime in MH/DL for <10 workers)',
    docField: 'shopActCertificateFileUrl',
    instructorSummary: 'Required for physical commercial premises, studios, clinics, warehouses, and agencies employing workers.',
    thresholdOrExemption: 'Lifetime or exempt for solo home-based freelancers in certain states.'
  },
  MUNICIPAL_TRADE_LICENSE: {
    code: 'MUNICIPAL_TRADE_LICENSE',
    title: 'Municipal Trade / Eating House / Health License',
    authority: 'Local Municipal Corporation & State Police',
    categoryGroup: 'baseline_local',
    numberField: 'municipalTradeLicenseNumber',
    regex: '^[A-Za-z0-9\\/-]{4,35}$',
    formatHint: 'Municipal Trade License No.',
    expiryRequired: true,
    renewalCycle: 'Annual renewal mandatory',
    docField: 'tradeLicenseFileUrl',
    instructorSummary: 'Mandatory annual municipal approval for physical shops, salons, spas, restaurants, workshops, warehouses, and factories.',
    thresholdOrExemption: 'Applies to physical commercial premises.'
  },
  FIRE_NOC: {
    code: 'FIRE_NOC',
    title: 'Fire & Life Safety NOC',
    authority: 'State Fire & Emergency Services',
    categoryGroup: 'environment_safety',
    numberField: 'fireNocNumber',
    regex: '^[A-Za-z0-9\\/-]{4,35}$',
    formatHint: 'State Fire NOC Certificate No.',
    expiryRequired: true,
    renewalCycle: '1–3 years',
    docField: 'fireNocFileUrl',
    instructorSummary: 'Mandatory for commercial kitchens, restaurants, warehouses, factories, coaching centers, and event venues exceeding municipal height/area thresholds.',
    thresholdOrExemption: 'Subject to state fire safety area/height norms.'
  },
  REPAIR_SKILL_CERT: {
    code: 'REPAIR_SKILL_CERT',
    title: 'Technical Repair Skill / OEM Service Certificate (Optional)',
    authority: 'NSDC / PMKVY / OEM Service Program',
    categoryGroup: 'specialized_services',
    numberField: 'repairSkillCertNumber',
    regex: '^[A-Za-z0-9\\/-]{4,35}$',
    formatHint: 'NSDC / PMKVY / OEM Technician Cert No.',
    expiryRequired: false,
    renewalCycle: 'Optional trust badge',
    docField: 'repairSkillCertFileUrl',
    instructorSummary: 'Optional skill certification for mobile, laptop, and electronics repair technicians. Local repair shops fixing customer devices are exempt from CPCB E-Waste Refurbisher EPR and BIS CRS manufacturing registration.',
    thresholdOrExemption: 'E-Waste EPR applies only to commercial bulk refurbishment & resale, not individual repairs.'
  },
  ARTISAN_PEHCHAN_CARD: {
    code: 'ARTISAN_PEHCHAN_CARD',
    title: 'Artisan Pehchan Card / Handloom Mark / GI Tag (Optional)',
    authority: 'Office of DC (Handicrafts) / DC (Handlooms), Ministry of Textiles',
    categoryGroup: 'commercial_authorization',
    numberField: 'artisanPehchanId',
    regex: '^[A-Za-z0-9\\/-]{4,30}$',
    formatHint: 'Pehchan Artisan ID / Handloom Mark No.',
    expiryRequired: false,
    renewalCycle: 'Optional artisan benefit ID',
    docField: 'artisanPehchanFileUrl',
    instructorSummary: 'Recommended for handicraft/handloom artisans and tailors. Under Notification 56/2018-CT & 03/2018-IGST, eligible handicraft artisans making inter-state supplies below ₹20L (₹10L special states) are exempt from compulsory GST registration.',
    thresholdOrExemption: 'Inter-state GST exemption up to ₹20L for notified handicraft artisans.'
  },
  AGRI_SEED_LICENSE: {
    code: 'AGRI_SEED_LICENSE',
    title: 'Seed Dealer / Sale License',
    authority: 'State Department of Agriculture (Seeds Act, 1966 & Seeds Control Order, 1983)',
    categoryGroup: 'agriculture_inputs',
    numberField: 'agriSeedLicenseNumber',
    regex: '^[A-Za-z0-9\\/-]{4,30}$',
    formatHint: 'State Agri Dept Seed License No.',
    expiryRequired: true,
    renewalCycle: '3–5 years',
    docField: 'agriSeedLicenseFileUrl',
    instructorSummary: 'Mandatory for selling notified agricultural/horticultural seeds and saplings commercially.',
    thresholdOrExemption: 'Unprocessed farm-grown produce is exempt.'
  },
  AGRI_FERTILIZER_FCO: {
    code: 'AGRI_FERTILIZER_FCO',
    title: 'Fertilizer Dealer / Manufacturing Authorization (FCO)',
    authority: 'State Agriculture Dept (Fertiliser Control Order, 1985)',
    categoryGroup: 'agriculture_inputs',
    numberField: 'agriFertilizerLicenseNumber',
    regex: '^[A-Za-z0-9\\/-]{4,30}$',
    formatHint: 'FCO Authorization / Certificate of Source No.',
    expiryRequired: true,
    renewalCycle: '3–5 years',
    docField: 'agriFertilizerFileUrl',
    instructorSummary: 'Mandatory under FCO 1985 to sell chemical, bio, or organic fertilizers commercially.',
    thresholdOrExemption: 'Requires Form O / Principal Certificate of Source.'
  },
  MNRE_SOLAR_VENDOR: {
    code: 'MNRE_SOLAR_VENDOR',
    title: 'MNRE / DISCOM Rooftop Solar Vendor Empanelment',
    authority: 'Ministry of New & Renewable Energy (MNRE) / State DISCOM',
    categoryGroup: 'environment_safety',
    numberField: 'mnreSolarVendorId',
    regex: '^[A-Za-z0-9\\/-]{4,30}$',
    formatHint: 'PM Surya Ghar / State DISCOM Vendor ID',
    expiryRequired: true,
    renewalCycle: 'Per DISCOM empanelment',
    docField: 'mnreSolarVendorFileUrl',
    instructorSummary: 'Required for grid-connected rooftop solar subsidy/net-metering installations; ALMM & BIS certification apply to PV modules and inverters.',
    thresholdOrExemption: 'Recommended for solar equipment sellers; mandatory for subsidized grid installations.'
  },
  RERA_AGENT_REG: {
    code: 'RERA_AGENT_REG',
    title: 'State RERA Real Estate Agent Registration',
    authority: 'State Real Estate Regulatory Authority (RERA Act, 2016)',
    categoryGroup: 'professional_council',
    numberField: 'reraRegistrationNumber',
    regex: '^[A-Za-z0-9\\/-]{5,30}$',
    formatHint: 'State RERA Agent Reg. No. (e.g. A51800012345)',
    expiryRequired: true,
    renewalCycle: '5 years',
    docField: 'reraCertificateFileUrl',
    instructorSummary: 'Mandatory under Sec 9 of RERA Act, 2016 before facilitating sale/purchase of RERA-registered real estate projects.',
    thresholdOrExemption: 'Mandatory for property brokers dealing in RERA projects.'
  },
  PSARA_SECURITY_LICENSE: {
    code: 'PSARA_SECURITY_LICENSE',
    title: 'PSARA Private Security Agency License',
    authority: 'State Home Department Controlling Authority (PSARA Act, 2005)',
    categoryGroup: 'specialized_services',
    numberField: 'psaraLicenseNumber',
    regex: '^[A-Za-z0-9\\/-]{5,30}$',
    formatHint: 'State PSARA License No.',
    expiryRequired: true,
    renewalCycle: '5 years',
    docField: 'psaraLicenseFileUrl',
    instructorSummary: 'Mandatory under PSARA Act, 2005 for private security guard & event bouncer agencies (requires police verification and accredited training MoU).',
    thresholdOrExemption: 'Zero exemption for supplying private security guards.'
  }
};

export const CATEGORY_COMPLIANCE_MAP = {
  // Goods Business Models (8)
  individual_retail: { required: [], recommended: [] },
  business_seller: {
    required: ['SHOP_AND_ESTABLISHMENT', 'MUNICIPAL_TRADE_LICENSE'],
    recommended: ['IP_TRADEMARK_COPYRIGHT', 'BRAND_AUTHORIZATION_NOC']
  },
  manufacturer: {
    required: ['MUNICIPAL_TRADE_LICENSE', 'LEGAL_METRIC_LMPC', 'FACTORY_AND_POLLUTION_NOC', 'CPCB_EPR_PLASTIC_EWASTE'],
    recommended: ['BIS_ISI_QCO', 'FIRE_NOC']
  },
  wholesaler: {
    required: ['SHOP_AND_ESTABLISHMENT', 'MUNICIPAL_TRADE_LICENSE'],
    recommended: ['FIRE_NOC', 'LEGAL_METRIC_LMPC', 'BRAND_AUTHORIZATION_NOC']
  },
  import_export: {
    required: ['IEC_DGFT', 'AD_CODE_ICEGATE', 'LEGAL_METRIC_LMPC', 'CPCB_EPR_PLASTIC_EWASTE'],
    recommended: ['RCMC_EPC']
  },
  private_label: {
    required: ['LEGAL_METRIC_LMPC', 'CPCB_EPR_PLASTIC_EWASTE'],
    recommended: ['IP_TRADEMARK_COPYRIGHT', 'BRAND_AUTHORIZATION_NOC']
  },
  dropshipper: {
    required: [],
    recommended: ['BRAND_AUTHORIZATION_NOC']
  },
  digital_product: {
    required: ['DATA_SECURITY_PRIVACY'],
    recommended: ['IP_TRADEMARK_COPYRIGHT']
  },

  // Goods Industry Domains (13)
  electronics_gadgets: {
    required: ['BIS_CRS_ELECTRONICS', 'CPCB_EPR_PLASTIC_EWASTE'],
    recommended: ['LEGAL_METRIC_LMPC', 'BEE_STAR_LABEL']
  },
  fashion_apparel: {
    required: [],
    recommended: ['LEGAL_METRIC_LMPC', 'CPCB_EPR_PLASTIC_EWASTE']
  },
  home_living: {
    required: [],
    recommended: ['LEGAL_METRIC_LMPC', 'BIS_ISI_QCO']
  },
  groceries_food: {
    required: ['FSSAI_LICENSE', 'LEGAL_METRIC_LMPC'],
    recommended: ['CPCB_EPR_PLASTIC_EWASTE']
  },
  health_wellness: {
    required: ['LEGAL_METRIC_LMPC'],
    recommended: ['FSSAI_LICENSE', 'CDSCO_MEDICAL_DEVICE', 'AYUSH_LICENSE_GMP']
  },
  beauty_personal_care: {
    required: ['CDSCO_COSMETICS', 'LEGAL_METRIC_LMPC', 'CPCB_EPR_PLASTIC_EWASTE'],
    recommended: ['BRAND_AUTHORIZATION_NOC']
  },
  sports_fitness: {
    required: [],
    recommended: ['LEGAL_METRIC_LMPC', 'BIS_ISI_QCO']
  },
  automotive_parts: {
    required: [],
    recommended: ['LEGAL_METRIC_LMPC', 'BIS_ISI_QCO']
  },
  toys_baby_products: {
    required: ['BIS_ISI_QCO', 'LEGAL_METRIC_LMPC'],
    recommended: ['CPCB_EPR_PLASTIC_EWASTE']
  },
  books_stationery: {
    required: [],
    recommended: ['IP_TRADEMARK_COPYRIGHT']
  },
  industrial_scientific: {
    required: [],
    recommended: ['LEGAL_METRIC_LMPC', 'BIS_ISI_QCO', 'FACTORY_AND_POLLUTION_NOC']
  },
  jewelry_watches: {
    required: [],
    recommended: ['BIS_HALLMARK_HUID', 'LEGAL_METRIC_LMPC']
  },
  pet_supplies: {
    required: [],
    recommended: ['LEGAL_METRIC_LMPC', 'FSSAI_LICENSE']
  },
  artisan_handicrafts: {
    required: [],
    recommended: ['ARTISAN_PEHCHAN_CARD']
  },
  agriculture_farming: {
    required: [],
    recommended: ['AGRI_SEED_LICENSE', 'AGRI_FERTILIZER_FCO']
  },
  food_catering_cloud_kitchen: {
    required: ['FSSAI_LICENSE'],
    recommended: ['LEGAL_METRIC_LMPC']
  },
  solar_renewable_energy: {
    required: ['BIS_CRS_ELECTRONICS', 'CPCB_EPR_PLASTIC_EWASTE'],
    recommended: ['MNRE_SOLAR_VENDOR', 'BIS_ISI_QCO']
  },

  // Services Categories (19)
  local_service: {
    required: [],
    recommended: ['SHOP_AND_ESTABLISHMENT']
  },
  in_shop_service: {
    required: ['SHOP_AND_ESTABLISHMENT', 'MUNICIPAL_TRADE_LICENSE'],
    recommended: ['FIRE_NOC']
  },
  online_service: {
    required: ['DATA_SECURITY_PRIVACY'],
    recommended: ['IP_TRADEMARK_COPYRIGHT']
  },
  professional_service: {
    required: ['STATUTORY_PROFESSIONAL_REG'],
    recommended: ['DATA_SECURITY_PRIVACY']
  },
  freelancer: {
    required: [],
    recommended: ['DATA_SECURITY_PRIVACY', 'IP_TRADEMARK_COPYRIGHT']
  },
  agency: {
    required: ['SHOP_AND_ESTABLISHMENT', 'DATA_SECURITY_PRIVACY'],
    recommended: ['IP_TRADEMARK_COPYRIGHT']
  },
  consulting_firm: {
    required: ['SHOP_AND_ESTABLISHMENT', 'DATA_SECURITY_PRIVACY'],
    recommended: ['STATUTORY_PROFESSIONAL_REG']
  },
  enterprise_service: {
    required: ['SHOP_AND_ESTABLISHMENT', 'DATA_SECURITY_PRIVACY'],
    recommended: ['FACTORY_AND_POLLUTION_NOC']
  },
  home_repair_maintenance: {
    required: [],
    recommended: ['SHOP_AND_ESTABLISHMENT', 'CEA_ELECTRICAL_CONTRACTOR']
  },
  cleaning_pest_control: {
    required: ['SHOP_AND_ESTABLISHMENT'],
    recommended: ['MUNICIPAL_TRADE_LICENSE', 'CIBRC_PEST_CONTROL']
  },
  beauty_wellness_services: {
    required: [],
    recommended: ['SHOP_AND_ESTABLISHMENT', 'MUNICIPAL_TRADE_LICENSE']
  },
  health_fitness_services: {
    required: [],
    recommended: ['STATUTORY_PROFESSIONAL_REG', 'SHOP_AND_ESTABLISHMENT']
  },
  tech_software_services: {
    required: ['DATA_SECURITY_PRIVACY'],
    recommended: ['IP_TRADEMARK_COPYRIGHT']
  },
  creative_multimedia: {
    required: [],
    recommended: ['IP_TRADEMARK_COPYRIGHT']
  },
  professional_legal_services: {
    required: ['STATUTORY_PROFESSIONAL_REG'],
    recommended: ['DATA_SECURITY_PRIVACY']
  },
  education_tutoring: {
    required: [],
    recommended: ['COACHING_EDUCATION_REG', 'IP_TRADEMARK_COPYRIGHT']
  },
  events_wedding_services: {
    required: [],
    recommended: ['MUNICIPAL_TRADE_LICENSE', 'FIRE_NOC']
  },
  automotive_services: {
    required: ['SHOP_AND_ESTABLISHMENT'],
    recommended: ['MUNICIPAL_TRADE_LICENSE', 'FACTORY_AND_POLLUTION_NOC']
  },
  logistics_relocation: {
    required: ['TRANSPORT_CARRIAGE_RTO', 'DATA_SECURITY_PRIVACY'],
    recommended: ['MUNICIPAL_TRADE_LICENSE', 'FIRE_NOC']
  },
  real_estate_property_services: {
    required: [],
    recommended: ['RERA_AGENT_REG', 'DATA_SECURITY_PRIVACY']
  },
  security_facility_services: {
    required: ['SHOP_AND_ESTABLISHMENT', 'DATA_SECURITY_PRIVACY'],
    recommended: ['PSARA_SECURITY_LICENSE']
  },

  // Legacy & Compatibility Categories
  beauty: { required: ['CDSCO_COSMETICS'], recommended: ['LEGAL_METRIC_LMPC'] },
  fitness: { required: [], recommended: ['SHOP_AND_ESTABLISHMENT'] },
  education: { required: [], recommended: ['COACHING_EDUCATION_REG'] },
  events: { required: [], recommended: ['MUNICIPAL_TRADE_LICENSE', 'FIRE_NOC'] },
  travel: { required: [], recommended: ['TRANSPORT_CARRIAGE_RTO'] },
  healthcare: { required: ['STATUTORY_PROFESSIONAL_REG'], recommended: ['DATA_SECURITY_PRIVACY'] },
  home_services: { required: [], recommended: ['SHOP_AND_ESTABLISHMENT'] },
  professional_services: { required: ['STATUTORY_PROFESSIONAL_REG'], recommended: ['DATA_SECURITY_PRIVACY'] },
  automotive: { required: [], recommended: ['SHOP_AND_ESTABLISHMENT', 'BIS_ISI_QCO'] },
  other: { required: [], recommended: ['SHOP_AND_ESTABLISHMENT'] }
};

export const SUBCATEGORY_COMPLIANCE_OVERRIDES = {
  // Goods model overrides
  electronics: { required: ['BIS_CRS_ELECTRONICS'], recommended: ['CPCB_EPR_PLASTIC_EWASTE'] },
  beauty: { required: ['CDSCO_COSMETICS'], recommended: ['BRAND_AUTHORIZATION_NOC'] },
  supermarket: { required: ['FSSAI_LICENSE', 'LEGAL_METRIC_LMPC'], recommended: ['FIRE_NOC'] },
  brand_store: { required: ['BRAND_AUTHORIZATION_NOC'], recommended: ['IP_TRADEMARK_COPYRIGHT'] },
  franchise_store: { required: ['BRAND_AUTHORIZATION_NOC'], recommended: [] },
  industrial: { required: ['BIS_ISI_QCO'], recommended: ['FACTORY_AND_POLLUTION_NOC'] },
  consumer_goods: { required: [], recommended: ['BIS_ISI_QCO', 'LEGAL_METRIC_LMPC'] },
  white_label: { required: ['BRAND_AUTHORIZATION_NOC'], recommended: ['IP_TRADEMARK_COPYRIGHT'] },
  private_brand_production: { required: ['BRAND_AUTHORIZATION_NOC'], recommended: ['IP_TRADEMARK_COPYRIGHT'] },
  custom_manufacturing: { required: [], recommended: ['BRAND_AUTHORIZATION_NOC'] },
  national_distributor: { required: ['BRAND_AUTHORIZATION_NOC'], recommended: [] },
  regional_distributor: { required: ['BRAND_AUTHORIZATION_NOC'], recommended: [] },
  international_importer: { required: ['IEC_DGFT', 'LEGAL_METRIC_LMPC'], recommended: ['CPCB_EPR_PLASTIC_EWASTE'] },
  international_exporter: { required: ['IEC_DGFT', 'AD_CODE_ICEGATE'], recommended: ['RCMC_EPC'] },
  global_trader: { required: ['IEC_DGFT', 'AD_CODE_ICEGATE'], recommended: ['RCMC_EPC'] },
  own_brand: { required: [], recommended: ['IP_TRADEMARK_COPYRIGHT'] },
  d2c_brand: { required: [], recommended: ['IP_TRADEMARK_COPYRIGHT'] },
  rebranded_products: { required: ['BRAND_AUTHORIZATION_NOC'], recommended: [] },
  international_dropshipper: { required: ['IEC_DGFT', 'LEGAL_METRIC_LMPC'], recommended: ['AD_CODE_ICEGATE'] },
  software: { required: ['DATA_SECURITY_PRIVACY'], recommended: ['IP_TRADEMARK_COPYRIGHT'] },
  courses: { required: [], recommended: ['IP_TRADEMARK_COPYRIGHT'] },
  templates: { required: [], recommended: ['IP_TRADEMARK_COPYRIGHT'] },
  ebooks: { required: [], recommended: ['IP_TRADEMARK_COPYRIGHT'] },
  digital_content: { required: [], recommended: ['IP_TRADEMARK_COPYRIGHT'] },

  // Goods domain overrides
  laptops_computers: { required: ['BIS_CRS_ELECTRONICS'], recommended: ['BEE_STAR_LABEL'] },
  smart_home_devices: { required: ['BIS_CRS_ELECTRONICS'], recommended: ['BEE_STAR_LABEL'] },
  smart_wearables: { required: ['BIS_CRS_ELECTRONICS'], recommended: [] },
  footwear: { required: ['BIS_ISI_QCO'], recommended: ['LEGAL_METRIC_LMPC'] },
  athletic_footwear: { required: ['BIS_ISI_QCO'], recommended: ['LEGAL_METRIC_LMPC'] },
  furniture: { required: ['BIS_ISI_QCO'], recommended: [] },
  kitchenware_cookware: { required: ['BIS_ISI_QCO'], recommended: ['LEGAL_METRIC_LMPC'] },
  lighting_fixtures: { required: ['BIS_CRS_ELECTRONICS', 'BEE_STAR_LABEL'], recommended: [] },
  organic_staples: { required: ['FSSAI_LICENSE', 'NPOP_ORGANIC_CERTIFICATION'], recommended: [] },
  beverages_tea_coffee: { required: ['FSSAI_LICENSE'], recommended: ['RCMC_EPC'] },
  spices_condiments: { required: ['FSSAI_LICENSE'], recommended: ['RCMC_EPC'] },
  vitamins_supplements: { required: ['FSSAI_LICENSE', 'LEGAL_METRIC_LMPC'], recommended: [] },
  sports_nutrition: { required: ['FSSAI_LICENSE', 'LEGAL_METRIC_LMPC'], recommended: [] },
  ayurvedic_herbal: { required: ['AYUSH_LICENSE_GMP'], recommended: ['LEGAL_METRIC_LMPC'] },
  medical_equipment: { required: ['CDSCO_MEDICAL_DEVICE', 'LEGAL_METRIC_LMPC'], recommended: [] },
  personal_hygiene: { required: ['CDSCO_COSMETICS'], recommended: ['CDSCO_MEDICAL_DEVICE'] },
  helmets_riding_gear: { required: ['BIS_ISI_QCO'], recommended: ['LEGAL_METRIC_LMPC'] },
  vehicle_electronics: { required: ['BIS_CRS_ELECTRONICS'], recommended: [] },
  safety_protective_gear: { required: ['BIS_ISI_QCO'], recommended: ['LEGAL_METRIC_LMPC'] },
  electrical_components: { required: ['BIS_ISI_QCO'], recommended: [] },
  packaging_shipping_supplies: { required: ['CPCB_EPR_PLASTIC_EWASTE'], recommended: [] },
  fine_gold_diamond_jewelry: { required: ['BIS_HALLMARK_HUID'], recommended: [] },
  gemstones_coins: { required: ['BIS_HALLMARK_HUID'], recommended: [] },
  smartwatches_bands: { required: ['BIS_CRS_ELECTRONICS', 'CPCB_EPR_PLASTIC_EWASTE'], recommended: [] },
  luxury_watches: { required: ['LEGAL_METRIC_LMPC'], recommended: ['BRAND_AUTHORIZATION_NOC', 'IEC_DGFT'] },
  pet_food_treats: { required: ['FSSAI_LICENSE'], recommended: ['LEGAL_METRIC_LMPC'] },
  pet_health_vitamins: { required: [], recommended: ['CDSCO_DRUG_RETAIL_WHOLESALE'] },

  // Services domain overrides
  restaurant: { required: ['FSSAI_LICENSE', 'MUNICIPAL_TRADE_LICENSE', 'FIRE_NOC'], recommended: ['IPRS_PPL_MUSIC_LICENSE'] },
  salon_spa: { required: ['MUNICIPAL_TRADE_LICENSE'], recommended: ['IPRS_PPL_MUSIC_LICENSE'] },
  print_shop: { required: ['MUNICIPAL_TRADE_LICENSE'], recommended: ['IP_TRADEMARK_COPYRIGHT', 'FACTORY_AND_POLLUTION_NOC'] },
  legal: { required: ['STATUTORY_PROFESSIONAL_REG'], recommended: [] },
  legal_documentation_contracts: { required: ['STATUTORY_PROFESSIONAL_REG'], recommended: [] },
  accounting: { required: ['STATUTORY_PROFESSIONAL_REG'], recommended: [] },
  business_incorporation: { required: ['STATUTORY_PROFESSIONAL_REG'], recommended: [] },
  trademark_ipr_services: { required: ['STATUTORY_PROFESSIONAL_REG'], recommended: ['IP_TRADEMARK_COPYRIGHT'] },
  healthcare: { required: ['STATUTORY_PROFESSIONAL_REG'], recommended: ['FACTORY_AND_POLLUTION_NOC'] },
  architecture: { required: ['STATUTORY_PROFESSIONAL_REG'], recommended: [] },
  financial_consulting: { required: [], recommended: ['SEBI_INVESTMENT_ADVISER', 'STATUTORY_PROFESSIONAL_REG'] },
  recruitment: { required: [], recommended: ['PSARA_EMIGRATION_RA'] },
  event_management: { required: ['IPRS_PPL_MUSIC_LICENSE'], recommended: ['FIRE_NOC', 'MUNICIPAL_TRADE_LICENSE'] },
  bpo_services: { required: ['DOT_OSP_TELECOM', 'DATA_SECURITY_PRIVACY'], recommended: [] },
  logistics_services: { required: ['TRANSPORT_CARRIAGE_RTO'], recommended: [] },
  electrician_services: { required: ['CEA_ELECTRICAL_CONTRACTOR'], recommended: [] },
  solar_installation_maintenance: { required: ['CEA_ELECTRICAL_CONTRACTOR'], recommended: [] },
  hvac_ac_service: { required: ['CEA_ELECTRICAL_CONTRACTOR'], recommended: [] },
  pest_control_treatment: { required: ['CIBRC_PEST_CONTROL'], recommended: [] },
  dietitian_nutrition_consulting: { required: ['STATUTORY_PROFESSIONAL_REG'], recommended: [] },
  physiotherapy_rehab: { required: ['STATUTORY_PROFESSIONAL_REG'], recommended: [] },
  mental_wellness_counseling: { required: ['STATUTORY_PROFESSIONAL_REG'], recommended: ['DATA_SECURITY_PRIVACY'] },
  home_nursing_elder_care: { required: ['STATUTORY_PROFESSIONAL_REG'], recommended: [] },
  cybersecurity_services: { required: ['DATA_SECURITY_PRIVACY'], recommended: [] },
  cloud_devops_infrastructure: { required: ['DATA_SECURITY_PRIVACY'], recommended: [] },
  ecommerce_development: { required: ['DATA_SECURITY_PRIVACY'], recommended: [] },
  photography_videography: { required: [], recommended: ['DGCA_DRONE_UIN', 'IP_TRADEMARK_COPYRIGHT'] },
  competitive_exam_coaching: { required: ['COACHING_EDUCATION_REG'], recommended: ['FIRE_NOC'] },
  coaching: { required: [], recommended: ['COACHING_EDUCATION_REG'] },
  catering_hospitality: { required: ['FSSAI_LICENSE'], recommended: ['FIRE_NOC'] },
  dj_sound_lighting: { required: ['IPRS_PPL_MUSIC_LICENSE'], recommended: ['MUNICIPAL_TRADE_LICENSE'] },
  wedding_planning_decor: { required: [], recommended: ['IPRS_PPL_MUSIC_LICENSE', 'FIRE_NOC'] },
  corporate_event_management: { required: [], recommended: ['IPRS_PPL_MUSIC_LICENSE', 'FIRE_NOC'] },
  event_photography_films: { required: [], recommended: ['DGCA_DRONE_UIN'] },
  car_wash_detailing: { required: [], recommended: ['FACTORY_AND_POLLUTION_NOC'] },
  roadside_breakdown_assistance: { required: ['TRANSPORT_CARRIAGE_RTO'], recommended: [] },
  warehouse_storage_solutions: { required: ['MUNICIPAL_TRADE_LICENSE', 'FIRE_NOC'], recommended: ['FSSAI_LICENSE'] },
  freight_forwarding: { required: ['TRANSPORT_CARRIAGE_RTO'], recommended: ['IEC_DGFT'] },

  // Expanded repair, artisan, agri, cloud-kitchen, solar, real estate & security overrides
  mobile_repair: { required: [], recommended: ['REPAIR_SKILL_CERT'] },
  electronics_repair: { required: [], recommended: ['REPAIR_SKILL_CERT'] },
  repair_shop: { required: [], recommended: ['REPAIR_SKILL_CERT'] },
  tailoring_alterations: { required: [], recommended: ['ARTISAN_PEHCHAN_CARD'] },
  tailoring_boutique: { required: [], recommended: ['ARTISAN_PEHCHAN_CARD'] },
  handmade: { required: [], recommended: ['ARTISAN_PEHCHAN_CARD'] },
  handloom_textiles: { required: [], recommended: ['ARTISAN_PEHCHAN_CARD'] },
  pottery_woodcraft: { required: [], recommended: ['ARTISAN_PEHCHAN_CARD'] },
  handmade_jewelry_decor: { required: [], recommended: ['ARTISAN_PEHCHAN_CARD'] },
  gi_tagged_crafts: { required: [], recommended: ['ARTISAN_PEHCHAN_CARD'] },
  bamboo_cane_crafts: { required: [], recommended: ['ARTISAN_PEHCHAN_CARD'] },
  cloud_kitchen: { required: ['FSSAI_LICENSE', 'FIRE_NOC'], recommended: ['MUNICIPAL_TRADE_LICENSE'] },
  home_bakery_tiffin: { required: ['FSSAI_LICENSE'], recommended: [] },
  packaged_sweets_namkeen: { required: ['FSSAI_LICENSE', 'LEGAL_METRIC_LMPC'], recommended: [] },
  bakery_confectionery: { required: ['FSSAI_LICENSE', 'LEGAL_METRIC_LMPC'], recommended: [] },
  artisanal_beverages: { required: ['FSSAI_LICENSE'], recommended: [] },
  cctv_security_installation: { required: [], recommended: ['CEA_ELECTRICAL_CONTRACTOR', 'DATA_SECURITY_PRIVACY'] },
  cctv_access_control: { required: [], recommended: ['CEA_ELECTRICAL_CONTRACTOR', 'DATA_SECURITY_PRIVACY'] },
  seeds_saplings: { required: ['AGRI_SEED_LICENSE'], recommended: [] },
  fertilizers_soil_nutrients: { required: ['AGRI_FERTILIZER_FCO'], recommended: [] },
  crop_protection_pesticides: { required: ['CIBRC_PEST_CONTROL'], recommended: [] },
  solar_panels_inverters: { required: ['BIS_CRS_ELECTRONICS', 'BIS_ISI_QCO'], recommended: ['MNRE_SOLAR_VENDOR'] },
  solar_batteries_ups: { required: ['BIS_CRS_ELECTRONICS', 'CPCB_EPR_PLASTIC_EWASTE'], recommended: [] },
  solar_water_heaters: { required: ['BIS_ISI_QCO'], recommended: ['MNRE_SOLAR_VENDOR'] },
  property_brokerage_leasing: { required: ['RERA_AGENT_REG'], recommended: [] },
  security_guard_services: { required: ['PSARA_SECURITY_LICENSE'], recommended: [] },
  event_bouncer_security: { required: ['PSARA_SECURITY_LICENSE'], recommended: [] },
  wellness_devices: { required: ['CDSCO_MEDICAL_DEVICE'], recommended: ['BIS_CRS_ELECTRONICS'] }
};

export const CUSTOM_TAXONOMY_KEYWORD_RULES = [
  {
    pattern: /(food|bakery|sweet|spice|milk|dairy|cater|kitchen|tea|coffee|organic|snack|beverage|grocery)/i,
    required: ['FSSAI_LICENSE', 'LEGAL_METRIC_LMPC'],
    recommended: []
  },
  {
    pattern: /(pharma|drug|medicine|clinic|ayurveda|ayush|herbal|supplement|medical|physio|nurse|doctor|dental)/i,
    required: ['STATUTORY_PROFESSIONAL_REG'],
    recommended: ['CDSCO_MEDICAL_DEVICE', 'AYUSH_LICENSE_GMP', 'CDSCO_DRUG_RETAIL_WHOLESALE']
  },
  {
    pattern: /(cosmetic|beauty|skin|hair|perfume|salon|spa|makeup)/i,
    required: ['CDSCO_COSMETICS'],
    recommended: ['MUNICIPAL_TRADE_LICENSE']
  },
  {
    pattern: /(mobile|phone|laptop|computer|electronic|tv|appliance).*repair|repair.*(mobile|phone|laptop|electronic|shop)/i,
    required: [],
    recommended: ['REPAIR_SKILL_CERT']
  },
  {
    pattern: /^(?!.*repair).*(electronic|gadget|mobile|phone|laptop|computer|led|solar|battery|appliance|camera)/i,
    required: ['BIS_CRS_ELECTRONICS', 'CPCB_EPR_PLASTIC_EWASTE'],
    recommended: ['BEE_STAR_LABEL']
  },
  {
    pattern: /(artisan|handicraft|handloom|pottery|tailor)/i,
    required: [],
    recommended: ['ARTISAN_PEHCHAN_CARD']
  },
  {
    pattern: /(seed|sapling|nursery_plant)/i,
    required: ['AGRI_SEED_LICENSE'],
    recommended: []
  },
  {
    pattern: /(fertilizer|manure|soil_nutrient)/i,
    required: ['AGRI_FERTILIZER_FCO'],
    recommended: []
  },
  {
    pattern: /(real_estate|property_broker|rera)/i,
    required: ['RERA_AGENT_REG'],
    recommended: []
  },
  {
    pattern: /(security_guard|bouncer|psara)/i,
    required: ['PSARA_SECURITY_LICENSE'],
    recommended: []
  },
  {
    pattern: /(toy|baby|kid|nursery)/i,
    required: ['BIS_ISI_QCO'],
    recommended: ['LEGAL_METRIC_LMPC']
  },
  {
    pattern: /(jewel|gold|silver|diamond|bullion)/i,
    required: ['BIS_HALLMARK_HUID'],
    recommended: []
  },
  {
    pattern: /(helmet|ppe|footwear|shoe|furniture|cookware|steel|switchgear|cable|tyre)/i,
    required: ['BIS_ISI_QCO'],
    recommended: ['LEGAL_METRIC_LMPC']
  },
  {
    pattern: /(import|export|customs|overseas|global_trad)/i,
    required: ['IEC_DGFT', 'AD_CODE_ICEGATE'],
    recommended: ['LEGAL_METRIC_LMPC', 'RCMC_EPC']
  },
  {
    pattern: /(pest|fumigation|insect|termite)/i,
    required: ['CIBRC_PEST_CONTROL'],
    recommended: []
  },
  {
    pattern: /(electric|wiring|wireman|hvac)/i,
    required: ['CEA_ELECTRICAL_CONTRACTOR'],
    recommended: []
  },
  {
    pattern: /(legal|advocate|lawyer|chartered|tax|audit|architect|counsel)/i,
    required: ['STATUTORY_PROFESSIONAL_REG'],
    recommended: []
  },
  {
    pattern: /(logistics|courier|mover|packer|freight|transport|cargo|delivery)/i,
    required: ['TRANSPORT_CARRIAGE_RTO'],
    recommended: []
  },
  {
    pattern: /(software|cloud|saas|ai|cyber|bpo|data|tech|devops|web|app)/i,
    required: ['DATA_SECURITY_PRIVACY'],
    recommended: ['IP_TRADEMARK_COPYRIGHT']
  },
  {
    pattern: /(coach|tutor|academy|school|exam|training)/i,
    required: ['COACHING_EDUCATION_REG'],
    recommended: []
  },
  {
    pattern: /(music|dj|sound|event|wedding)/i,
    required: [],
    recommended: ['IPRS_PPL_MUSIC_LICENSE', 'FIRE_NOC']
  }
];

const addComplianceTrigger = (bucketMap, code, level, triggerTag) => {
  const def = COMPLIANCE_REGISTRY[code];
  if (!def) return;

  const existing = bucketMap.get(code);
  if (!existing) {
    bucketMap.set(code, {
      ...def,
      requirementLevel: level,
      triggeredBy: [triggerTag]
    });
    return;
  }

  if (level === 'required' && existing.requirementLevel !== 'required') {
    existing.requirementLevel = 'required';
  }
  if (!existing.triggeredBy.includes(triggerTag)) {
    existing.triggeredBy.push(triggerTag);
  }
};

export const resolveComplianceProfile = ({
  countryCode = 'IN',
  spaceType = 'goods',
  categories = [],
  subcategories = [],
  entityType,
  gstStatus
} = {}) => {
  const resolvedCountry = JURISDICTION_CORE_PROFILES[countryCode] ? countryCode : 'IN';
  const resolvedSpaceType = normalizeSpaceType(spaceType);
  const normalizedCategories = normalizeRequiredCategories(categories);
  const normalizedSubcategories = normalizeSubcategories(subcategories);

  const tierProfile = resolveComplianceTier({
    spaceType: resolvedSpaceType,
    categories: normalizedCategories,
    subcategories: normalizedSubcategories,
    entityType,
    gstStatus
  });

  const resolvedEntityType = tierProfile.resolvedEntityType;
  const resolvedGstStatus = tierProfile.effectiveGstStatus;

  const coreFields = getCoreComplianceFields({
    countryCode: resolvedCountry,
    entityType: resolvedEntityType,
    gstStatus: resolvedGstStatus,
    tierProfile
  });

  const itemBucket = new Map();
  const customTaxonomyMatches = [];
  const unmappedCustomTerms = [];

  for (const cat of normalizedCategories) {
    const rule = CATEGORY_COMPLIANCE_MAP[cat];
    if (rule) {
      rule.required.forEach((code) => addComplianceTrigger(itemBucket, code, 'required', `category:${cat}`));
      rule.recommended.forEach((code) => addComplianceTrigger(itemBucket, code, 'recommended', `category:${cat}`));
    } else {
      const matchedCodes = [];
      for (const kwRule of CUSTOM_TAXONOMY_KEYWORD_RULES) {
        if (kwRule.pattern.test(cat)) {
          kwRule.required.forEach((code) => {
            addComplianceTrigger(itemBucket, code, 'required', `custom_category:${cat}`);
            matchedCodes.push(code);
          });
          kwRule.recommended.forEach((code) => {
            addComplianceTrigger(itemBucket, code, 'recommended', `custom_category:${cat}`);
            matchedCodes.push(code);
          });
        }
      }
      if (matchedCodes.length > 0) {
        customTaxonomyMatches.push({ term: cat, scope: 'category', matchedCodes: Array.from(new Set(matchedCodes)) });
      } else if (!SELLER_CATEGORIES_SET.has(cat)) {
        unmappedCustomTerms.push({ term: cat, scope: 'category' });
      }
    }
  }

  for (const sub of normalizedSubcategories) {
    const rule = SUBCATEGORY_COMPLIANCE_OVERRIDES[sub];
    if (rule) {
      rule.required.forEach((code) => addComplianceTrigger(itemBucket, code, 'required', `subcategory:${sub}`));
      rule.recommended.forEach((code) => addComplianceTrigger(itemBucket, code, 'recommended', `subcategory:${sub}`));
    } else if (!SELLER_SUBCATEGORIES_SET.has(sub)) {
      const matchedCodes = [];
      for (const kwRule of CUSTOM_TAXONOMY_KEYWORD_RULES) {
        if (kwRule.pattern.test(sub)) {
          kwRule.required.forEach((code) => {
            addComplianceTrigger(itemBucket, code, 'required', `custom_subcategory:${sub}`);
            matchedCodes.push(code);
          });
          kwRule.recommended.forEach((code) => {
            addComplianceTrigger(itemBucket, code, 'recommended', `custom_subcategory:${sub}`);
            matchedCodes.push(code);
          });
        }
      }
      if (matchedCodes.length > 0) {
        customTaxonomyMatches.push({ term: sub, scope: 'subcategory', matchedCodes: Array.from(new Set(matchedCodes)) });
      } else {
        unmappedCustomTerms.push({ term: sub, scope: 'subcategory' });
      }
    }
  }

  const requiredItems = [];
  const recommendedItems = [];

  for (const item of itemBucket.values()) {
    if (item.requirementLevel === 'required') {
      requiredItems.push(item);
    } else {
      recommendedItems.push(item);
    }
  }

  return {
    spaceType: resolvedSpaceType,
    countryCode: resolvedCountry,
    entityType: resolvedEntityType,
    gstStatus: resolvedGstStatus,
    tierProfile,
    jurisdictionProfile: JURISDICTION_CORE_PROFILES[resolvedCountry],
    entityTypes: ENTITY_TYPES,
    gstStatusOptions: GST_STATUS_OPTIONS,
    coreFields,
    requiredItems,
    recommendedItems,
    customTaxonomyMatches,
    unmappedCustomTerms
  };
};

const readStoredCoreValue = (businessDetail = {}, key) => {
  if (key === 'gstin') {
    return businessDetail.gstin || businessDetail.gstNumber || '';
  }
  if (key === 'cinOrLlpinOrRegNumber') {
    return businessDetail.cinOrLlpinOrRegNumber || businessDetail.cinNumber || '';
  }
  if (key === 'legalEntityName') {
    return businessDetail.legalEntityName || businessDetail.businessLegalName || businessDetail.legalFullName || '';
  }
  if (key === 'authorizedSignatoryName') {
    return businessDetail.authorizedSignatoryName || businessDetail.authorizedSignatory?.name || '';
  }
  if (key === 'authorizedSignatoryPan') {
    return businessDetail.authorizedSignatoryPan || businessDetail.authorizedSignatory?.pan || '';
  }
  return businessDetail[key] ?? '';
};

const readStoredLicenseEntry = (businessDetail = {}, item) => {
  const fromLicenses = businessDetail?.licenses?.[item.code];
  const fromFlatNumber = item.numberField ? businessDetail?.[item.numberField] : '';
  const fromFlatFile = item.docField ? businessDetail?.[item.docField] : '';

  return {
    licenseNumber: String(fromLicenses?.licenseNumber || fromFlatNumber || '').trim(),
    fileUrl: String(fromLicenses?.fileUrl || fromFlatFile || '').trim(),
    expiryDate: String(fromLicenses?.expiryDate || '').trim(),
    noExpiry: Boolean(fromLicenses?.noExpiry)
  };
};

export const computeComplianceCompleteness = ({ complianceProfile, businessDetail = {}, now = new Date() }) => {
  const requiredCore = (complianceProfile?.coreFields || []).filter((field) => field.required);
  const requiredItems = complianceProfile?.requiredItems || [];

  const missingCodes = [];
  let completedRequired = 0;

  for (const field of requiredCore) {
    const val = String(readStoredCoreValue(businessDetail, field.key) || '').trim();
    if (val) {
      completedRequired += 1;
    } else {
      missingCodes.push(field.key);
    }
  }

  const expiringSoonCodes = [];
  const expiredCodes = [];
  const allTrackedItems = [...requiredItems, ...(complianceProfile?.recommendedItems || [])];

  for (const item of allTrackedItems) {
    const entry = readStoredLicenseEntry(businessDetail, item);
    if (item.requirementLevel === 'required') {
      if (entry.licenseNumber || entry.fileUrl) {
        completedRequired += 1;
      } else {
        missingCodes.push(item.code);
      }
    }

    if (!entry.noExpiry && entry.expiryDate) {
      const exp = new Date(entry.expiryDate);
      if (!Number.isNaN(exp.getTime())) {
        const diffDays = (exp.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
        if (diffDays < 0) {
          expiredCodes.push(item.code);
        } else if (diffDays <= 30) {
          expiringSoonCodes.push(item.code);
        }
      }
    }
  }

  const totalRequired = requiredCore.length + requiredItems.length;
  const percentage = totalRequired === 0 ? 100 : Math.round((completedRequired / totalRequired) * 100);

  return {
    completedRequired,
    totalRequired,
    percentage,
    missingCodes,
    expiringSoonCodes,
    expiredCodes
  };
};

