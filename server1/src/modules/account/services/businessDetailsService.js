import { AppError } from '../../../shared/base/AppError.js';
import {
  normalizeRequiredCategories,
  normalizeSubcategories
} from '../../../shared/utils/taxonomyHelper.js';
import {
  COMPLIANCE_REGISTRY,
  JURISDICTION_CORE_PROFILES,
  computeComplianceCompleteness,
  resolveComplianceProfile
} from '../config/complianceMatrix.js';

const SHARED_FIELDS = new Set([
  'country',
  'countryCode',
  'categories',
  'subcategories',
  'legalFullName',
  'dateOfBirth',
  'businessLegalName',
  'businessContactEmail',
  'businessContactPhone',
  'residentialAddress',
  'businessAddress',
  'shopAddress',
  'registeredBusinessAddress',
  'shop_name',
  'shop_type',
  'shop_business_email',
  'shop_business_phone',
  'seller_full_name',
  'seller_date_of_birth',
  'seller_id',
  'shop_id'
]);

const COUNTRY_ALIAS_TO_CODE = {
  IN: 'IN',
  INDIA: 'IN',
  US: 'US',
  USA: 'US',
  'UNITED STATES': 'US',
  UK: 'UK',
  'UNITED KINGDOM': 'UK',
  GB: 'UK',
  AE: 'AE',
  UAE: 'AE',
  'UNITED ARAB EMIRATES': 'AE'
};

const normalizeCountryCode = (value) => {
  if (!value) return 'IN';
  const key = String(value).trim().toUpperCase();
  return COUNTRY_ALIAS_TO_CODE[key] || 'IN';
};

const toDateOnly = (value) => {
  if (!value) return '';
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }

  const text = String(value).trim();
  if (!text) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
  if (/^\d{4}-\d{2}-\d{2}T/.test(text)) return text.slice(0, 10);

  const parsed = new Date(text);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }

  return '';
};

const formatAddressSummary = (address = {}) => {
  if (!address || typeof address !== 'object') return '';
  if (address.full_address || address.fullAddress || address.fullAddressLine) {
    return String(address.full_address || address.fullAddress || address.fullAddressLine).trim();
  }
  return [
    address.address_line_1,
    address.address_line_2,
    address.address_city || address.city,
    address.address_state || address.state,
    address.address_pin_code || address.shop_pin_code,
    address.address_country || address.country
  ]
    .map((part) => (typeof part === 'string' ? part.trim() : ''))
    .filter(Boolean)
    .join(', ');
};

const getSharedData = ({ user, shop }) => {
  const categories = normalizeRequiredCategories(shop?.categories);
  const subcategories = normalizeSubcategories(shop?.subcategories);
  const residentialAddress = formatAddressSummary(user?.personal_address);
  const businessAddress = formatAddressSummary(shop?.store_address);
  const countryCode = normalizeCountryCode(
    shop?.store_address?.country ||
      user?.personal_address?.address_country ||
      user?.personal_address?.country ||
      'IN'
  );
  const shopType = shop?.shop_type || shop?.space_type || 'goods';
  const shopName = shop?.shop_name || shop?.space_name || '';
  const shopBusinessEmail = shop?.business_email || '';
  const shopBusinessPhone = shop?.business_phone || '';

  return {
    country: countryCode,
    countryCode,
    shop_type: shopType,
    spaceType: shopType,
    categories,
    subcategories,
    seller_full_name: user?.seller_full_name || user?.full_name || '',
    seller_date_of_birth: toDateOnly(user?.date_of_birth),
    shop_name: shopName,
    businessLegalName: shopName,
    shop_business_email: shopBusinessEmail,
    businessContactEmail: shopBusinessEmail,
    shop_business_phone: shopBusinessPhone,
    businessContactPhone: shopBusinessPhone,
    residentialAddress,
    businessAddress,
    shopAddress: businessAddress,
    registeredBusinessAddress: businessAddress,
    seller_id: shop?.seller_id || user?.seller_id || user?.user_id || '',
    shop_id: shop?.shop_id || ''
  };
};

const UPPERCASE_ID_FIELDS = new Set([
  'panNumber',
  'gstin',
  'gstNumber',
  'gstEnrollmentId',
  'cinOrLlpinOrRegNumber',
  'cinNumber',
  'udyamRegistrationNumber'
]);

const sanitizeDetailsPayload = (payload = {}) => {
  const details = {};

  Object.entries(payload).forEach(([key, value]) => {
    if (SHARED_FIELDS.has(key)) return;

    if (key === 'certificates') {
      details.certificates = Array.isArray(value)
        ? value.map((item) => {
            const next = item && typeof item === 'object' ? { ...item } : {};
            delete next.fileData;

            if (typeof next.fileUrl === 'string') {
              next.fileUrl = next.fileUrl.trim();
            }

            return next;
          })
        : [];
      return;
    }

    if (key === 'licenses' && value && typeof value === 'object' && !Array.isArray(value)) {
      const cleanedLicenses = {};
      Object.entries(value).forEach(([code, entry]) => {
        if (!entry || typeof entry !== 'object') return;
        const nextEntry = { ...entry };
        delete nextEntry.fileData;
        if (typeof nextEntry.licenseNumber === 'string') {
          nextEntry.licenseNumber = nextEntry.licenseNumber.trim();
        }
        if (typeof nextEntry.fileUrl === 'string') {
          nextEntry.fileUrl = nextEntry.fileUrl.trim();
        }
        cleanedLicenses[code] = nextEntry;
      });
      details.licenses = cleanedLicenses;
      return;
    }

    if (UPPERCASE_ID_FIELDS.has(key) && typeof value === 'string') {
      details[key] = value.trim().toUpperCase();
      return;
    }

    details[key] = typeof value === 'string' ? value.trim() : value;
  });

  // Keep canonical + legacy GSTIN / CIN fields synchronized without breaking existing callers.
  const resolvedGstin = details.gstin || details.gstNumber;
  if (resolvedGstin !== undefined) {
    details.gstin = resolvedGstin;
    details.gstNumber = resolvedGstin;
  }

  const resolvedCin = details.cinOrLlpinOrRegNumber || details.cinNumber;
  if (resolvedCin !== undefined) {
    details.cinOrLlpinOrRegNumber = resolvedCin;
    details.cinNumber = resolvedCin;
  }

  return details;
};

const validateJurisdictionCoreIds = (cleanedDetails, countryCode) => {
  const jp = JURISDICTION_CORE_PROFILES[countryCode] || JURISDICTION_CORE_PROFILES.IN;

  if (cleanedDetails.panNumber && jp.taxIdRegex) {
    const panRegex = new RegExp(jp.taxIdRegex);
    if (!panRegex.test(cleanedDetails.panNumber)) {
      throw new AppError(400, `${jp.taxIdLabel} format invalid. Expected: ${jp.taxIdFormatHint}`);
    }
  }

  if (cleanedDetails.gstin && jp.indirectTaxRegex) {
    const gstRegex = new RegExp(jp.indirectTaxRegex);
    if (!gstRegex.test(cleanedDetails.gstin)) {
      throw new AppError(400, `${jp.indirectTaxLabel} format invalid. Expected: ${jp.indirectTaxFormatHint}`);
    }
  }

  if (cleanedDetails.udyamRegistrationNumber && jp.msmeRegex) {
    const msmeRegex = new RegExp(jp.msmeRegex);
    if (!msmeRegex.test(cleanedDetails.udyamRegistrationNumber)) {
      throw new AppError(400, `${jp.msmeLabel} format invalid. Expected: ${jp.msmeFormatHint}`);
    }
  }

  if (cleanedDetails.licenses && typeof cleanedDetails.licenses === 'object') {
    for (const [code, entry] of Object.entries(cleanedDetails.licenses)) {
      const def = COMPLIANCE_REGISTRY[code];
      const numVal = String(entry?.licenseNumber || '').trim();
      if (def?.regex && numVal) {
        const reg = new RegExp(def.regex);
        if (!reg.test(numVal)) {
          throw new AppError(400, `${def.title} format invalid. Expected: ${def.formatHint}`);
        }
      }
    }
  }
};

const buildCompliancePayload = ({ sharedData, businessDetail }) => {
  const complianceRequirements = resolveComplianceProfile({
    countryCode: sharedData.countryCode,
    spaceType: sharedData.shop_type,
    categories: sharedData.categories,
    subcategories: sharedData.subcategories,
    entityType: businessDetail.entityType || undefined,
    gstStatus: businessDetail.gstStatus || undefined
  });

  const complianceCompleteness = computeComplianceCompleteness({
    complianceProfile: complianceRequirements,
    businessDetail
  });

  return {
    complianceRequirements,
    complianceCompleteness
  };
};

export class BusinessDetailsService {
  constructor({ accountRepository }) {
    this.accountRepository = accountRepository;
  }

  async getMyBusinessDetails({ user_id, seller_id }) {
    const [user, shop, businessDetails] = await Promise.all([
      this.accountRepository.findUserByOwner(user_id, seller_id),
      this.accountRepository.findShopByUserId(user_id, seller_id, { skipSellerIdResolution: true }),
      this.accountRepository.findBusinessDetailsBySellerId(seller_id)
    ]);

    if (!user) {
      throw new AppError(404, 'User not found');
    }

    if (!shop) {
      throw new AppError(404, 'Shop not found');
    }

    const sharedData = getSharedData({ user, shop });
    const businessDetail = businessDetails?.business_detail || businessDetails?.details || {};
    const { complianceRequirements, complianceCompleteness } = buildCompliancePayload({
      sharedData,
      businessDetail
    });

    return {
      sharedData,
      businessDetail,
      details: businessDetail,
      complianceRequirements,
      complianceCompleteness
    };
  }

  async upsertMyBusinessDetails({ user_id, seller_id, payload }) {
    const [user, shop] = await Promise.all([
      this.accountRepository.findUserByOwner(user_id, seller_id),
      this.accountRepository.findShopByUserId(user_id, seller_id, { skipSellerIdResolution: true })
    ]);

    if (!user) {
      throw new AppError(404, 'User not found');
    }

    if (!shop) {
      throw new AppError(404, 'Shop not found');
    }

    const sharedData = getSharedData({ user, shop });
    const cleanedDetails = sanitizeDetailsPayload(payload || {});
    validateJurisdictionCoreIds(cleanedDetails, sharedData.countryCode);

    const record = await this.accountRepository.upsertBusinessDetails(seller_id, cleanedDetails);
    const businessDetail = record?.business_detail || record?.details || {};
    const { complianceRequirements, complianceCompleteness } = buildCompliancePayload({
      sharedData,
      businessDetail
    });

    return {
      message: 'Business details updated successfully',
      sharedData,
      businessDetail,
      details: businessDetail,
      complianceRequirements,
      complianceCompleteness
    };
  }

  async clearMyBusinessDetails({ user_id, seller_id }) {
    const [user, shop] = await Promise.all([
      this.accountRepository.findUserByOwner(user_id, seller_id),
      this.accountRepository.findShopByUserId(user_id, seller_id, { skipSellerIdResolution: true })
    ]);

    if (!user) {
      throw new AppError(404, 'User not found');
    }

    if (!shop) {
      throw new AppError(404, 'Shop not found');
    }

    await this.accountRepository.deleteBusinessDetailsBySellerId(seller_id);
    const sharedData = getSharedData({ user, shop });
    const { complianceRequirements, complianceCompleteness } = buildCompliancePayload({
      sharedData,
      businessDetail: {}
    });

    return {
      message: 'Business details cleared successfully',
      sharedData,
      businessDetail: {},
      details: {},
      complianceRequirements,
      complianceCompleteness
    };
  }
}
