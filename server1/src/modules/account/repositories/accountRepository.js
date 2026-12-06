

import { pgPool } from '../../../config/postgres.js';
import { delByPrefix, delCached, withCache } from '../../../utils/cacheService.js';
import { SellerShop } from '../entities/SellerShopEntity.js';
import {
  normalizeRequiredCategories,
  normalizeSubcategories,
  normalizeTaxonomyValues
} from '../../../shared/utils/taxonomyHelper.js';

const PROFILE_USER_COLUMNS =
  'user_id, seller_id, full_name, seller_full_name, email, seller_email, phone, seller_phone_number, email_verified, phone_verified, profile_photo_url, seller_profile_image, date_of_birth, gender, nationality, alternate_contact_number, short_bio, social_media_links, personal_address, seller_account_status, seller_verification_status, created_at, updated_at, seller_created_at, seller_updated_at';
const PAYMENT_METHOD_COLUMNS =
  'seller_id, bank1_account_holder_name, bank1_bank_name, bank1_account_number, bank1_ifsc_code, bank1_branch_name, bank1_account_type, bank2_account_holder_name, bank2_bank_name, bank2_account_number, bank2_ifsc_code, bank2_branch_name, bank2_account_type, upi_id_holder_name, upi_id, upi_qr_code_image, paypal_account_holder_name, paypal_id, created_at, updated_at';

const SELLER_ID_TTL_SECONDS = 300;
const USER_PROFILE_TTL_SECONDS = 60;
const SHOP_TTL_SECONDS = 120;
const BUSINESS_DETAILS_TTL_SECONDS = 120;

const toIntegerOrNull = (value) => {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
};

const normalizeObject = (value, fallback = {}) =>
  value && typeof value === 'object' && !Array.isArray(value) ? value : fallback;

const MAX_PERSONAL_SOCIAL_LINKS = 5;
const MAX_BUSINESS_SOCIAL_LINKS = 8;
const MAX_CUSTOMER_SUPPORT_NUMBERS = 10;

const inferSocialMediaNameFromUrl = (url) => {
  const value = typeof url === 'string' ? url.trim() : '';
  if (!value) {
    return '';
  }

  try {
    const normalized = value.startsWith('http://') || value.startsWith('https://') ? value : `https://${value}`;
    const hostname = new URL(normalized).hostname.replace(/^www\./i, '');
    const firstSegment = hostname.split('.').filter(Boolean)[0] || '';
    return firstSegment ? firstSegment.charAt(0).toUpperCase() + firstSegment.slice(1) : '';
  } catch {
    return '';
  }
};

export const normalizeSocialLinks = (value, maxCount = MAX_PERSONAL_SOCIAL_LINKS) => {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .slice(0, maxCount)
    .map((entry) => {
      if (typeof entry === 'string') {
        const url = entry.trim();
        return {
          name: inferSocialMediaNameFromUrl(url),
          url
        };
      }

      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
        return null;
      }

      const url = typeof entry.url === 'string' ? entry.url.trim() : '';
      const nameCandidate =
        typeof entry.name === 'string'
          ? entry.name.trim()
          : typeof entry.platform === 'string'
            ? entry.platform.trim()
            : '';

      return {
        name: nameCandidate || inferSocialMediaNameFromUrl(url),
        url
      };
    })
    .filter((entry) => entry && entry.name && entry.url);
};

export const normalizeCustomerSupportNumbers = (value, legacySingleNumber = null) => {
  const source = Array.isArray(value)
    ? value
    : typeof legacySingleNumber === 'string' && legacySingleNumber.trim()
      ? [{ label: 'Primary Support', number: legacySingleNumber.trim() }]
      : [];

  const result = [];
  const seenNumbers = new Set();

  for (const entry of source) {
    if (result.length >= MAX_CUSTOMER_SUPPORT_NUMBERS) break;

    let label = '';
    let number = '';
    if (typeof entry === 'string') {
      number = entry.trim();
    } else if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
      label = typeof entry.label === 'string' ? entry.label.trim() : '';
      number = typeof entry.number === 'string' ? entry.number.trim() : '';
    }

    if (!number || seenNumbers.has(number)) {
      continue;
    }

    seenNumbers.add(number);
    result.push({ label, number });
  }

  return result;
};

const hasAnyPaymentValue = (...values) =>
  values.some((value) => value !== null && value !== undefined && String(value).trim() !== '');

const mapPaymentMethodRowToPayload = (row) => {
  if (!row) {
    return null;
  }

  const bankAccounts = [];

  if (
    hasAnyPaymentValue(
      row.bank1_account_holder_name,
      row.bank1_bank_name,
      row.bank1_account_number,
      row.bank1_ifsc_code,
      row.bank1_branch_name,
      row.bank1_account_type
    )
  ) {
    bankAccounts.push({
      accountHolderName: row.bank1_account_holder_name || '',
      bankName: row.bank1_bank_name || '',
      accountNumber: row.bank1_account_number || '',
      ifscCode: row.bank1_ifsc_code || '',
      branchName: row.bank1_branch_name || '',
      accountType: row.bank1_account_type || ''
    });
  }

  if (
    hasAnyPaymentValue(
      row.bank2_account_holder_name,
      row.bank2_bank_name,
      row.bank2_account_number,
      row.bank2_ifsc_code,
      row.bank2_branch_name,
      row.bank2_account_type
    )
  ) {
    bankAccounts.push({
      accountHolderName: row.bank2_account_holder_name || '',
      bankName: row.bank2_bank_name || '',
      accountNumber: row.bank2_account_number || '',
      ifscCode: row.bank2_ifsc_code || '',
      branchName: row.bank2_branch_name || '',
      accountType: row.bank2_account_type || ''
    });
  }

  const upi = hasAnyPaymentValue(row.upi_id_holder_name, row.upi_id, row.upi_qr_code_image)
    ? {
        idHolderName: row.upi_id_holder_name || '',
        upiId: row.upi_id || '',
        qrCodeImage: row.upi_qr_code_image || ''
      }
    : {};

  const paypal = hasAnyPaymentValue(row.paypal_account_holder_name, row.paypal_id)
    ? {
        accountHolderName: row.paypal_account_holder_name || '',
        paypalId: row.paypal_id || ''
      }
    : {};

  return {
    bankAccounts,
    upi,
    paypal
  };
};

export class AccountRepository {
  async resolveSellerIdByUserId(user_id, fallback_seller_id = user_id) {
    if (!user_id) {
      return fallback_seller_id || user_id;
    }

    return withCache(`seller1:v1:identity:sellerId:${user_id}`, SELLER_ID_TTL_SECONDS, async () => {
      const { rows } = await pgPool.query(
        `SELECT user_id, seller_id
         FROM seller_users
         WHERE user_id = $1
         LIMIT 1`,
        [user_id]
      );

      const row = rows[0];
      if (!row) {
        return fallback_seller_id || user_id;
      }

      const existingSellerId = typeof row.seller_id === 'string' ? row.seller_id.trim() : '';
      if (existingSellerId) {
        return existingSellerId;
      }

      // Backfill missing seller_id so SQL user identity and Mongo shop identity stay connected.
      await pgPool.query(
        `UPDATE seller_users
         SET seller_id = $2, updated_at = NOW()
         WHERE user_id = $1
           AND (seller_id IS NULL OR BTRIM(seller_id) = '')`,
        [user_id, row.user_id]
      );

      return row.user_id;
    });
  }

  async findUserByOwner(user_id, seller_id = user_id) {
    return withCache(`seller1:v1:user:owner:${user_id}:${seller_id}`, USER_PROFILE_TTL_SECONDS, async () => {
      const { rows } = await pgPool.query(
        `SELECT ${PROFILE_USER_COLUMNS} FROM seller_users WHERE user_id = $1 AND COALESCE(seller_id, user_id) = $2 LIMIT 1`,
        [user_id, seller_id]
      );

      return rows[0] || null;
    });
  }

  async updateSellerUserProfile(userId, payload) {
    const {
      seller_full_name,
      seller_profile_image,
      seller_date_of_birth,
      date_of_birth,
      dob,
      seller_gender,
      gender,
      seller_nationality,
      nationality,
      seller_alternate_contact_number,
      alternate_contact_number,
      seller_short_bio,
      short_bio,
      personal_social_links,
      seller_social_media_links,
      seller_personal_address
    } = payload;

    const hasProfileImageField = Object.prototype.hasOwnProperty.call(payload, 'seller_profile_image');
    const normalizedProfileImage =
      hasProfileImageField && typeof seller_profile_image === 'string'
        ? seller_profile_image.trim() || null
        : hasProfileImageField
          ? seller_profile_image ?? null
          : null;

    const hasDateOfBirthField =
      Object.prototype.hasOwnProperty.call(payload, 'seller_date_of_birth') ||
      Object.prototype.hasOwnProperty.call(payload, 'date_of_birth') ||
      Object.prototype.hasOwnProperty.call(payload, 'dob');
    const rawDateOfBirth =
      seller_date_of_birth !== undefined
        ? seller_date_of_birth
        : date_of_birth !== undefined
          ? date_of_birth
          : dob;
    const normalizedDateOfBirth =
      hasDateOfBirthField && typeof rawDateOfBirth === 'string'
        ? rawDateOfBirth.trim() || null
        : null;

    const hasGenderField =
      Object.prototype.hasOwnProperty.call(payload, 'seller_gender') ||
      Object.prototype.hasOwnProperty.call(payload, 'gender');
    const rawGender = seller_gender !== undefined ? seller_gender : gender;
    const normalizedGender =
      hasGenderField && typeof rawGender === 'string' ? rawGender.trim() || null : null;

    const hasNationalityField =
      Object.prototype.hasOwnProperty.call(payload, 'seller_nationality') ||
      Object.prototype.hasOwnProperty.call(payload, 'nationality');
    const rawNationality = seller_nationality !== undefined ? seller_nationality : nationality;
    const normalizedNationality =
      hasNationalityField && typeof rawNationality === 'string' ? rawNationality.trim() || null : null;

    const hasAlternateContactField =
      Object.prototype.hasOwnProperty.call(payload, 'seller_alternate_contact_number') ||
      Object.prototype.hasOwnProperty.call(payload, 'alternate_contact_number');
    const rawAlternateContact =
      seller_alternate_contact_number !== undefined ? seller_alternate_contact_number : alternate_contact_number;
    const normalizedAlternateContact =
      hasAlternateContactField && typeof rawAlternateContact === 'string'
        ? rawAlternateContact.trim() || null
        : null;

    const hasShortBioField =
      Object.prototype.hasOwnProperty.call(payload, 'seller_short_bio') ||
      Object.prototype.hasOwnProperty.call(payload, 'short_bio');
    const rawShortBio = seller_short_bio !== undefined ? seller_short_bio : short_bio;
    const normalizedShortBio =
      hasShortBioField && typeof rawShortBio === 'string' ? rawShortBio.trim() : null;

    const rawSocialLinks =
      personal_social_links !== undefined ? personal_social_links : seller_social_media_links;
    const normalizedSocialMediaLinks =
      rawSocialLinks !== undefined ? normalizeSocialLinks(rawSocialLinks, MAX_PERSONAL_SOCIAL_LINKS) : null;

    const { rows } = await pgPool.query(
      `UPDATE seller_users
       SET
         seller_full_name = COALESCE($2, seller_full_name),
         full_name = COALESCE($2, full_name),
         seller_profile_image = CASE WHEN $11::boolean THEN $3 ELSE seller_profile_image END,
         profile_photo_url = CASE WHEN $11::boolean THEN $3 ELSE profile_photo_url END,
         date_of_birth = CASE WHEN $14::boolean THEN $4::date ELSE date_of_birth END,
         gender = CASE WHEN $15::boolean THEN $5 ELSE gender END,
         nationality = CASE WHEN $16::boolean THEN $6 ELSE nationality END,
         alternate_contact_number = CASE WHEN $12::boolean THEN $7 ELSE alternate_contact_number END,
         short_bio = CASE WHEN $13::boolean THEN $8 ELSE short_bio END,
         social_media_links = COALESCE($9::jsonb, social_media_links),
         personal_address = COALESCE($10::jsonb, personal_address),
         updated_at = NOW(),
         seller_updated_at = NOW()
       WHERE user_id = $1
       RETURNING ${PROFILE_USER_COLUMNS}`,
      [
        userId,
        seller_full_name ?? null,
        normalizedProfileImage,
        normalizedDateOfBirth,
        normalizedGender,
        normalizedNationality,
        normalizedAlternateContact,
        normalizedShortBio,
        rawSocialLinks !== undefined ? JSON.stringify(normalizedSocialMediaLinks) : null,
        seller_personal_address ? JSON.stringify(seller_personal_address) : null,
        hasProfileImageField,
        hasAlternateContactField,
        hasShortBioField,
        hasDateOfBirthField,
        hasGenderField,
        hasNationalityField
      ]
    );

    const updatedUser = rows[0] || null;
    await delByPrefix(`seller1:v1:user:owner:${userId}`);
    if (updatedUser && (hasProfileImageField || seller_full_name !== undefined)) {
      const syncDoc = {};
      const finalPhoto = updatedUser.seller_profile_image;
      const finalName = updatedUser.seller_full_name;
      if (hasProfileImageField) {
        syncDoc.seller_profile_image = finalPhoto;
      }
      if (seller_full_name !== undefined && finalName) {
        syncDoc.seller_full_name = finalName;
      }
      if (Object.keys(syncDoc).length > 0) {
        SellerShop.updateMany(
          { $or: [{ seller_id: updatedUser.seller_id }, { seller_id: updatedUser.user_id }] },
          { $set: syncDoc }
        )
          .then(() => delByPrefix('seller1:v1:shop:'))
          .catch((err) => {
            console.warn('[Shop Sync] Could not sync owner profile to Mongo shops:', err.message);
          });
      }
    }

    return updatedUser;
  }

  async getSellerUserPaymentDetails(seller_id) {
    const { rows } = await pgPool.query(
      `SELECT ${PAYMENT_METHOD_COLUMNS} FROM seller_payment_methods WHERE seller_id = $1 LIMIT 1`,
      [seller_id]
    );

    if (!rows[0]) {
      return null;
    }

    return mapPaymentMethodRowToPayload(rows[0]);
  }

  async updateSellerUserPaymentDetails(seller_id, paymentDetails) {
    const [bank1 = {}, bank2 = {}] = Array.isArray(paymentDetails?.bankAccounts)
      ? paymentDetails.bankAccounts.slice(0, 2)
      : [];
    const upi = paymentDetails?.upi || {};
    const paypal = paymentDetails?.paypal || {};

    const normalizeAccountType = (type) => {
      if (!type) return null;
      const val = String(type).trim().toLowerCase();
      if (val === 'businesssavings') return 'savings';
      if (val === 'businesscurrent') return 'current';
      if (val === 'savings' || val === 'current') return val;
      return 'savings';
    };

    const { rows } = await pgPool.query(
      `INSERT INTO seller_payment_methods (
         seller_id,
         bank1_account_holder_name,
         bank1_bank_name,
         bank1_account_number,
         bank1_ifsc_code,
         bank1_branch_name,
         bank1_account_type,
         bank2_account_holder_name,
         bank2_bank_name,
         bank2_account_number,
         bank2_ifsc_code,
         bank2_branch_name,
         bank2_account_type,
         upi_id_holder_name,
         upi_id,
         upi_qr_code_image,
         paypal_account_holder_name,
         paypal_id
       )
       VALUES (
         $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18
       )
       ON CONFLICT (seller_id)
       DO UPDATE SET
         bank1_account_holder_name = EXCLUDED.bank1_account_holder_name,
         bank1_bank_name = EXCLUDED.bank1_bank_name,
         bank1_account_number = EXCLUDED.bank1_account_number,
         bank1_ifsc_code = EXCLUDED.bank1_ifsc_code,
         bank1_branch_name = EXCLUDED.bank1_branch_name,
         bank1_account_type = EXCLUDED.bank1_account_type,
         bank2_account_holder_name = EXCLUDED.bank2_account_holder_name,
         bank2_bank_name = EXCLUDED.bank2_bank_name,
         bank2_account_number = EXCLUDED.bank2_account_number,
         bank2_ifsc_code = EXCLUDED.bank2_ifsc_code,
         bank2_branch_name = EXCLUDED.bank2_branch_name,
         bank2_account_type = EXCLUDED.bank2_account_type,
         upi_id_holder_name = EXCLUDED.upi_id_holder_name,
         upi_id = EXCLUDED.upi_id,
         upi_qr_code_image = EXCLUDED.upi_qr_code_image,
         paypal_account_holder_name = EXCLUDED.paypal_account_holder_name,
         paypal_id = EXCLUDED.paypal_id,
         updated_at = NOW()
       RETURNING *`,
      [
        seller_id,
        bank1.accountHolderName || null,
        bank1.bankName || null,
        bank1.accountNumber || null,
        bank1.ifscCode || null,
        bank1.branchName || null,
        normalizeAccountType(bank1.accountType),
        bank2.accountHolderName || null,
        bank2.bankName || null,
        bank2.accountNumber || null,
        bank2.ifscCode || null,
        bank2.branchName || null,
        normalizeAccountType(bank2.accountType),
        upi.idHolderName || null,
        upi.upiId || null,
        upi.qrCodeImage || null,
        paypal.accountHolderName || null,
        paypal.paypalId || null
      ]
    );

    return mapPaymentMethodRowToPayload(rows[0] || null);
  }

  async clearSellerUserPaymentDetails(seller_id) {
    const { rowCount } = await pgPool.query(
      `DELETE FROM seller_payment_methods
       WHERE seller_id = $1`,
      [seller_id]
    );

    return rowCount > 0;
  }

  async findShopByUserId(userId, seller_id = userId, options = {}) {
    const resolvedSellerId = options?.skipSellerIdResolution
      ? (seller_id || userId)
      : await this.resolveSellerIdByUserId(userId, seller_id || userId);

    return withCache(`seller1:v1:shop:user:${userId}:seller:${resolvedSellerId}`, SHOP_TTL_SECONDS, async () => {
      const shopFromMongo = await SellerShop.findOne({
        $or: [{ seller_id: resolvedSellerId }, { user_id: userId }]
      }).lean();
      return shopFromMongo || null;
    });
  }

  async updateSellerShop(user_id, seller_id, payload) {
    const resolvedSellerId = await this.resolveSellerIdByUserId(user_id, seller_id || user_id);
    const existingShop = await this.findShopByUserId(user_id, resolvedSellerId, { skipSellerIdResolution: true });
    if (!existingShop) {
      return null;
    }

    const shop_name = payload.shop_name;
    const shop_logo_url = payload.shop_logo_url;
    const shop_banner_url = payload.shop_banner_url;
    const shop_images = payload.shop_images;
    const shop_description = payload.shop_description;
    const established_year = payload.established_year;
    const business_email = payload.business_email;
    const business_phone = payload.business_phone;
    const alternate_business_phone = payload.alternate_business_phone;
    const customer_support_number = payload.customer_support_number;
    const customer_support_numbers = payload.customer_support_numbers;
    const business_social_links = payload.business_social_links;
    const location_type = payload.location_type;
    const shop_type = payload.shop_type;
    const shop_status = payload.shop_status;
    const categories = payload.categories;
    const subcategories = payload.subcategories;
    const store_address = payload.store_address;
    const operating_hours = payload.operating_hours;

    const setPayload = {};

    if (shop_name !== undefined) {
      setPayload.shop_name = shop_name;
    }

    if (shop_type !== undefined) {
      const rawType = String(shop_type).trim().toLowerCase();
      const resolvedType = ['services', 'service', 'service_seller', 'service_provider'].includes(rawType)
        ? 'services'
        : ['hybrid', 'hybrid_seller'].includes(rawType)
          ? 'hybrid_seller'
          : 'goods';
      setPayload.shop_type = resolvedType;
    }

    if (shop_status !== undefined) {
      setPayload.shop_status = shop_status;
    }

    if (shop_logo_url !== undefined) {
      setPayload.shop_logo_url = shop_logo_url;
    }

    if (shop_banner_url !== undefined) {
      setPayload.shop_banner_url = shop_banner_url;
    }

    if (shop_images !== undefined) {
      setPayload.shop_images = Array.isArray(shop_images) ? normalizeTaxonomyValues(shop_images) : [];
    }

    if (shop_description !== undefined) {
      setPayload.shop_description = shop_description;
    }

    if (established_year !== undefined) {
      setPayload.established_year = toIntegerOrNull(established_year);
    }

    if (business_email !== undefined) {
      setPayload.business_email = typeof business_email === 'string' ? business_email.trim().toLowerCase() || null : null;
    }

    if (business_phone !== undefined) {
      setPayload.business_phone = typeof business_phone === 'string' ? business_phone.trim() || null : null;
    }

    if (alternate_business_phone !== undefined) {
      setPayload.alternate_business_phone =
        typeof alternate_business_phone === 'string' ? alternate_business_phone.trim() || null : null;
    }

    if (customer_support_numbers !== undefined) {
      const normalizedSupport = normalizeCustomerSupportNumbers(customer_support_numbers);
      setPayload.customer_support_numbers = normalizedSupport;
      setPayload.customer_support_number = normalizedSupport[0]?.number || null;
    } else if (customer_support_number !== undefined) {
      const singleNumber = typeof customer_support_number === 'string' ? customer_support_number.trim() : '';
      setPayload.customer_support_number = singleNumber || null;
      setPayload.customer_support_numbers = singleNumber
        ? [{ label: 'Primary Support', number: singleNumber }]
        : [];
    }

    if (business_social_links !== undefined) {
      setPayload.business_social_links = normalizeSocialLinks(business_social_links, MAX_BUSINESS_SOCIAL_LINKS);
    }

    if (location_type !== undefined) {
      setPayload.location_type = location_type;
    }

    const slugify = (text) =>
      String(text || '')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'shop';

    if (payload.shop_slug !== undefined) {
      setPayload.shop_slug = slugify(payload.shop_slug);
    } else if (shop_name !== undefined && (!existingShop.shop_slug || existingShop.shop_slug.trim() === '')) {
      const targetShopId = existingShop.shop_id || resolvedSellerId;
      setPayload.shop_slug = `${slugify(shop_name)}-${String(targetShopId).slice(-6)}`;
    }

    if (store_address !== undefined) {
      const normalizedAddress = normalizeObject(store_address);
      const fullAddress = normalizedAddress.full_address || normalizedAddress.fullAddress || '';
      const pinCode = normalizedAddress.shop_pin_code || normalizedAddress.shopPinCode || normalizedAddress.pinCode || '';
      setPayload.store_address = {
        ...normalizedAddress,
        fullAddress,
        full_address: fullAddress,
        shop_pin_code: pinCode,
        shopPinCode: pinCode
      };
    }

    if (operating_hours !== undefined) {
      const normalizedHours = normalizeObject(operating_hours);
      const openingTime = normalizedHours.opening_time || normalizedHours.openingTime || '';
      const closingTime = normalizedHours.closing_time || normalizedHours.closingTime || '';
      const workingDays = normalizedHours.working_days || normalizedHours.workingDays || 'mon_sat';
      const holidayMode = Boolean(normalizedHours.holiday_mode ?? normalizedHours.holidayMode ?? false);
      setPayload.operating_hours = {
        ...normalizedHours,
        openingTime,
        closingTime,
        workingDays,
        opening_time: openingTime,
        closing_time: closingTime,
        working_days: workingDays,
        holiday_mode: holidayMode,
        holidayMode
      };
    }

    if (categories !== undefined) {
      setPayload.categories = normalizeRequiredCategories(categories);
    }
    if (subcategories !== undefined) {
      setPayload.subcategories = normalizeSubcategories(subcategories);
    }

    if (operating_hours?.holiday_mode !== undefined && typeof operating_hours.holiday_mode === 'boolean') {
      setPayload.holiday_mode = operating_hours.holiday_mode;
    }

    setPayload.updatedAt = new Date();

    const updatedShop = await SellerShop.findOneAndUpdate(
      { seller_id: resolvedSellerId },
      { $set: setPayload },
      { returnDocument: 'after' }
    );

    await Promise.all([
      delByPrefix('seller1:v1:shop:'),
      delByPrefix(`seller1:v1:dashboard:seller:${resolvedSellerId}`)
    ]);

    return updatedShop?.toObject ? updatedShop.toObject() : updatedShop;
  }

  async updateSellerShopStatus(userId, seller_id, status) {
    const resolvedSellerId = await this.resolveSellerIdByUserId(userId, seller_id || userId);
    const existingShop = await this.findShopByUserId(userId, resolvedSellerId, { skipSellerIdResolution: true });
    if (!existingShop) {
      return null;
    }

    const updatedShop = await SellerShop.findOneAndUpdate(
      { seller_id: resolvedSellerId },
      {
        $set: {
          shop_status: status,
          updatedAt: new Date()
        }
      },
      { returnDocument: 'after' }
    );

    await Promise.all([
      delByPrefix('seller1:v1:shop:'),
      delByPrefix(`seller1:v1:dashboard:seller:${resolvedSellerId}`)
    ]);

    return updatedShop?.toObject ? updatedShop.toObject() : updatedShop;
  }

  async findBusinessDetailsBySellerId(seller_id) {
    return withCache(`seller1:v1:business:${seller_id}`, BUSINESS_DETAILS_TTL_SECONDS, async () => {
      const { rows } = await pgPool.query(
        `SELECT seller_id, business_detail, created_at, updated_at
         FROM seller_business_details
         WHERE seller_id = $1
         LIMIT 1`,
        [seller_id]
      );

      return rows[0] || null;
    });
  }

  async upsertBusinessDetails(seller_id, businessDetail) {
    const { rows } = await pgPool.query(
      `INSERT INTO seller_business_details (seller_id, business_detail)
       VALUES ($1, $2::jsonb)
       ON CONFLICT (seller_id)
       DO UPDATE SET business_detail = COALESCE(seller_business_details.business_detail, '{}'::jsonb) || EXCLUDED.business_detail, updated_at = NOW()
       RETURNING seller_id, business_detail, created_at, updated_at`,
      [seller_id, JSON.stringify(businessDetail || {})]
    );

    await delCached(`seller1:v1:business:${seller_id}`);
    return rows[0] || null;
  }

  async deleteBusinessDetailsBySellerId(seller_id) {
    const { rowCount } = await pgPool.query(
      `DELETE FROM seller_business_details
       WHERE seller_id = $1`,
      [seller_id]
    );

    await delCached(`seller1:v1:business:${seller_id}`);
    return rowCount > 0;
  }
}
