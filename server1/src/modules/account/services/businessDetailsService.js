import { AppError } from '../../../shared/base/AppError.js';
import {
  normalizeRequiredCategories,
  normalizeSubcategories
} from '../../../shared/utils/taxonomyHelper.js';

const SHARED_FIELDS = new Set([
  'country',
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
  'registeredOfficeAddress'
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

const normalizeCategories = (shop) => {
  const categories = normalizeRequiredCategories(shop?.categories);
  const rawType = String(shop?.space_type || shop?.shop_type || shop?.spaceType || '').trim().toLowerCase();
  const isHybrid = ['hybrid', 'hybrid_seller'].includes(rawType);
  return isHybrid ? categories : categories.slice(0, 1);
};

const getSharedData = ({ user, shop }) => {
  const categories = normalizeCategories(shop);
  const subcategories = normalizeSubcategories(shop?.subcategories);
  const residentialAddress = user?.personal_address?.fullAddressLine || '';
  const businessAddress = shop?.store_address?.fullAddress || '';
  const countryCode = normalizeCountryCode(user?.personal_address?.country || shop?.store_address?.country || 'IN');

  return {
    country: countryCode,
    countryCode,
    categories,
    subcategories,
    seller_full_name: user?.seller_full_name || user?.full_name || '',
    seller_date_of_birth: toDateOnly(user?.date_of_birth),
    shop_name: shop?.shop_name || shop?.space_name || '',
    businessLegalName: shop?.shop_name || shop?.space_name || '',
    shop_business_email: shop?.business_email || user?.seller_email || user?.email || '',
    businessContactEmail: shop?.business_email || user?.seller_email || user?.email || '',
    shop_business_phone: shop?.business_phone || user?.seller_phone_number || user?.phone || '',
    businessContactPhone: shop?.business_phone || user?.seller_phone_number || user?.phone || '',
    residentialAddress,
    businessAddress,
    shopAddress: businessAddress,
    registeredBusinessAddress: businessAddress,
    registeredOfficeAddress: businessAddress,
    seller_id: shop?.seller_id || user?.seller_id || user?.user_id || '',
    shop_id: shop?.shop_id || ''
  };
};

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

    details[key] = value;
  });

  return details;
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

    const businessDetail = businessDetails?.business_detail || businessDetails?.details || {};

    return {
      sharedData: getSharedData({ user, shop }),
      businessDetail,
      details: businessDetail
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

    const cleanedDetails = sanitizeDetailsPayload(payload || {});
    const record = await this.accountRepository.upsertBusinessDetails(seller_id, cleanedDetails);
    const businessDetail = record?.business_detail || record?.details || {};

    return {
      message: 'Business details updated successfully',
      sharedData: getSharedData({ user, shop }),
      businessDetail,
      details: businessDetail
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

    return {
      message: 'Business details cleared successfully',
      sharedData: getSharedData({ user, shop }),
      businessDetail: {},
      details: {}
    };
  }
}
