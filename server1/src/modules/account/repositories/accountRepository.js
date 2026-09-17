import { pgPool } from '../../../config/postgres.js';
import {
  SellerShop,
  normalizeShopTaxonomyFields,
  toUniqueStringArray
} from '../entities/SellerShopEntity.js';

const toIntegerOrNull = (value) => {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
};

const normalizeObject = (value, fallback = {}) =>
  value && typeof value === 'object' && !Array.isArray(value) ? value : fallback;

const MAX_PERSONAL_SOCIAL_MEDIA_LINKS = 5;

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

const normalizePersonalSocialMediaLinks = (value) => {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .slice(0, MAX_PERSONAL_SOCIAL_MEDIA_LINKS)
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
  async resolveSellerIdByUserId(userId, fallbackSellerId = userId) {
    const { rows } = await pgPool.query(
      `SELECT user_id, seller_id
       FROM seller_users
       WHERE user_id = $1
       LIMIT 1`,
      [userId]
    );

    const row = rows[0];
    if (!row) {
      return fallbackSellerId || userId;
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
      [userId, row.user_id]
    );

    return row.user_id;
  }

  async findUserByOwner(userId, sellerId = userId) {
    const { rows } = await pgPool.query(
      `SELECT * FROM seller_users WHERE user_id = $1 AND COALESCE(seller_id, user_id) = $2 LIMIT 1`,
      [userId, sellerId]
    );

    return rows[0] || null;
  }

  async updateSellerUserProfile(userId, payload) {
    const {
      seller_full_name,
      fullName = seller_full_name,
      seller_profile_image,
      profilePhoto = seller_profile_image,
      dateOfBirth,
      gender,
      nationality,
      alternateContactNumber,
      shortBio,
      socialMediaLinks,
      personalSocialMediaLinks,
      address
    } = payload;

    const hasProfilePhotoField = Object.prototype.hasOwnProperty.call(payload, 'profilePhoto') || Object.prototype.hasOwnProperty.call(payload, 'seller_profile_image');
    const photoValue = seller_profile_image !== undefined ? seller_profile_image : profilePhoto;
    const normalizedProfilePhoto =
      hasProfilePhotoField && typeof photoValue === 'string'
        ? photoValue.trim() || null
        : hasProfilePhotoField
          ? photoValue ?? null
          : null;

    const resolvedFullName = seller_full_name !== undefined ? seller_full_name : fullName;

    const shouldUpdateSocialMediaLinks =
      personalSocialMediaLinks !== undefined || socialMediaLinks !== undefined;
    const normalizedPersonalSocialMediaLinks = shouldUpdateSocialMediaLinks
      ? normalizePersonalSocialMediaLinks(personalSocialMediaLinks ?? socialMediaLinks)
      : null;

    const { rows } = await pgPool.query(
      `UPDATE seller_users
       SET
         seller_full_name = COALESCE($2, seller_full_name),
         full_name = COALESCE($2, full_name),
         seller_profile_image = CASE WHEN $11::boolean THEN $3 ELSE seller_profile_image END,
         profile_photo_url = CASE WHEN $11::boolean THEN $3 ELSE profile_photo_url END,
         date_of_birth = COALESCE(NULLIF($4, '')::date, date_of_birth),
         gender = COALESCE($5, gender),
         nationality = COALESCE($6, nationality),
         alternate_contact_number = COALESCE($7, alternate_contact_number),
         short_bio = COALESCE($8, short_bio),
         social_media_links = COALESCE($9::jsonb, social_media_links),
         personal_address = COALESCE($10::jsonb, personal_address),
         updated_at = NOW()
       WHERE user_id = $1
       RETURNING *`,
      [
        userId,
        resolvedFullName ?? null,
        normalizedProfilePhoto,
        dateOfBirth ?? '',
        gender ?? null,
        nationality ?? null,
        alternateContactNumber ?? null,
        shortBio ?? null,
        shouldUpdateSocialMediaLinks ? JSON.stringify(normalizedPersonalSocialMediaLinks) : null,
        address ? JSON.stringify(address) : null,
        hasProfilePhotoField
      ]
    );

    const updatedUser = rows[0] || null;
    if (updatedUser && (hasProfilePhotoField || resolvedFullName !== undefined)) {
      const syncDoc = {};
      const finalPhoto = updatedUser.seller_profile_image;
      const finalName = updatedUser.seller_full_name;
      if (hasProfilePhotoField) {
        syncDoc.seller_profile_image = finalPhoto;
        syncDoc.ownerPhotoUrl = finalPhoto;
      }
      if (resolvedFullName !== undefined && finalName) {
        syncDoc.seller_full_name = finalName;
        syncDoc.ownerName = finalName;
      }
      if (Object.keys(syncDoc).length > 0) {
        SellerShop.updateMany(
          { $or: [{ userId: updatedUser.user_id }, { sellerId: updatedUser.seller_id }] },
          { $set: syncDoc }
        ).catch((err) => {
          console.warn('[Shop Sync] Could not sync owner profile to Mongo shops:', err.message);
        });
      }
    }

    return updatedUser;
  }

  async getSellerUserPaymentDetails(sellerId) {
    const { rows } = await pgPool.query(
      `SELECT * FROM seller_payment_methods WHERE seller_id = $1 LIMIT 1`,
      [sellerId]
    );

    if (!rows[0]) {
      return null;
    }

    return mapPaymentMethodRowToPayload(rows[0]);
  }

  async updateSellerUserPaymentDetails(sellerId, paymentDetails) {
    const [bank1 = {}, bank2 = {}] = Array.isArray(paymentDetails?.bankAccounts)
      ? paymentDetails.bankAccounts.slice(0, 2)
      : [];
    const upi = paymentDetails?.upi || {};
    const paypal = paymentDetails?.paypal || {};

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
        sellerId,
        bank1.accountHolderName || null,
        bank1.bankName || null,
        bank1.accountNumber || null,
        bank1.ifscCode || null,
        bank1.branchName || null,
        bank1.accountType || null,
        bank2.accountHolderName || null,
        bank2.bankName || null,
        bank2.accountNumber || null,
        bank2.ifscCode || null,
        bank2.branchName || null,
        bank2.accountType || null,
        upi.idHolderName || null,
        upi.upiId || null,
        upi.qrCodeImage || null,
        paypal.accountHolderName || null,
        paypal.paypalId || null
      ]
    );

    return mapPaymentMethodRowToPayload(rows[0] || null);
  }

  async clearSellerUserPaymentDetails(sellerId) {
    const { rowCount } = await pgPool.query(
      `DELETE FROM seller_payment_methods
       WHERE seller_id = $1`,
      [sellerId]
    );

    return rowCount > 0;
  }

  async findShopByUserId(userId, sellerId = userId) {
    const resolvedSellerId = await this.resolveSellerIdByUserId(userId, sellerId || userId);
    const shopFromMongo = await SellerShop.findOne({
      $or: [{ seller_id: resolvedSellerId }, { sellerId: resolvedSellerId }]
    }).lean();
    if (shopFromMongo) {
      return shopFromMongo;
    }

    return null;
  }

  async updateSellerShop(userId, sellerId, payload) {
    const resolvedSellerId = await this.resolveSellerIdByUserId(userId, sellerId || userId);
    const existingShop = await this.findShopByUserId(userId, resolvedSellerId);
    if (!existingShop) {
      return null;
    }

    const {
      spaceName,
      shop_name,
      shopLogo,
      shop_logo_url,
      coverBannerImage,
      shop_banner_url,
      ownerPhoto,
      ownerPhotoUrl,
      seller_profile_image,
      shopImages,
      shop_images,
      shopDescription,
      shop_description,
      establishedYear,
      established_year,
      businessEmail,
      business_email,
      businessPhone,
      business_phone,
      customerSupportNumber,
      customer_support_number,
      locationType,
      location_type,
      category,
      categories,
      subcategory,
      subcategories,
      storeAddress,
      store_address,
      operatingHours,
      operating_hours
    } = payload;

    const setPayload = {};

    const resolvedShopName = shop_name || spaceName;
    if (resolvedShopName !== undefined) {
      setPayload.shop_name = resolvedShopName;
      setPayload.spaceName = resolvedShopName;
    }

    const resolvedShopLogo = shop_logo_url || shopLogo;
    if (resolvedShopLogo !== undefined) {
      setPayload.shop_logo_url = resolvedShopLogo;
      setPayload.shopLogoUrl = resolvedShopLogo;
    }

    const resolvedShopBanner = shop_banner_url || coverBannerImage;
    if (resolvedShopBanner !== undefined) {
      setPayload.shop_banner_url = resolvedShopBanner;
      setPayload.coverBannerImageUrl = resolvedShopBanner;
    }

    const resolvedOwnerPhoto = seller_profile_image || ownerPhotoUrl || ownerPhoto;
    if (resolvedOwnerPhoto !== undefined) {
      setPayload.seller_profile_image = resolvedOwnerPhoto;
      setPayload.ownerPhotoUrl = resolvedOwnerPhoto;
    }

    const resolvedShopImages = shop_images || shopImages;
    if (resolvedShopImages !== undefined) {
      const uniqueImages = Array.isArray(resolvedShopImages) ? toUniqueStringArray(resolvedShopImages) : [];
      setPayload.shop_images = uniqueImages;
      setPayload.shopImages = uniqueImages;
    }

    const resolvedShopDescription = shop_description || shopDescription;
    if (resolvedShopDescription !== undefined) {
      setPayload.shop_description = resolvedShopDescription;
      setPayload.shopDescription = resolvedShopDescription;
    }

    const resolvedEstablishedYear = established_year !== undefined ? established_year : establishedYear;
    if (resolvedEstablishedYear !== undefined) {
      setPayload.established_year = toIntegerOrNull(resolvedEstablishedYear);
      setPayload.establishedYear = toIntegerOrNull(resolvedEstablishedYear);
    }

    const resolvedBusinessEmail = business_email || businessEmail;
    if (resolvedBusinessEmail !== undefined) {
      setPayload.business_email = resolvedBusinessEmail;
      setPayload.businessEmail = resolvedBusinessEmail;
    }

    const resolvedBusinessPhone = business_phone || businessPhone;
    if (resolvedBusinessPhone !== undefined) {
      setPayload.business_phone = resolvedBusinessPhone;
      setPayload.businessPhone = resolvedBusinessPhone;
    }

    const resolvedCustomerSupportNumber = customer_support_number || customerSupportNumber;
    if (resolvedCustomerSupportNumber !== undefined) {
      setPayload.customer_support_number = resolvedCustomerSupportNumber;
      setPayload.customerSupportNumber = resolvedCustomerSupportNumber;
    }

    const resolvedLocationType = location_type || locationType;
    if (resolvedLocationType !== undefined) {
      setPayload.location_type = resolvedLocationType;
      setPayload.locationType = resolvedLocationType;
    }

    const resolvedStoreAddress = store_address || storeAddress;
    if (resolvedStoreAddress !== undefined) {
      setPayload.store_address = normalizeObject(resolvedStoreAddress);
      setPayload.storeAddress = normalizeObject(resolvedStoreAddress);
    }

    const resolvedOperatingHours = operating_hours || operatingHours;
    if (resolvedOperatingHours !== undefined) {
      setPayload.operating_hours = normalizeObject(resolvedOperatingHours);
      setPayload.operatingHours = normalizeObject(resolvedOperatingHours);
    }

    const hasCategoryUpdate = Object.prototype.hasOwnProperty.call(payload, 'categories') ||
      Object.prototype.hasOwnProperty.call(payload, 'category');
    const hasSubcategoryUpdate = Object.prototype.hasOwnProperty.call(payload, 'subcategories') ||
      Object.prototype.hasOwnProperty.call(payload, 'subcategory');

    if (hasCategoryUpdate || hasSubcategoryUpdate) {
      const normalizedTaxonomy = normalizeShopTaxonomyFields({
        categories,
        category,
        subcategories,
        subcategory
      });

      if (hasCategoryUpdate) {
        setPayload.categories = normalizedTaxonomy.categories;
      }
      if (hasSubcategoryUpdate) {
        setPayload.subcategories = normalizedTaxonomy.subcategories;
      }
    }

    const holidayMode = operating_hours?.holiday_mode || operating_hours?.holidayMode || operatingHours?.holidayMode;
    if (typeof holidayMode === 'boolean') {
      setPayload.holiday_mode = holidayMode;
      setPayload.holidayMode = holidayMode;
    }

    setPayload.updatedAt = new Date();

    const updatedShop = await SellerShop.findOneAndUpdate(
      { $or: [{ seller_id: resolvedSellerId }, { sellerId: resolvedSellerId }] },
      { $set: setPayload },
      { returnDocument: 'after' }
    );

    // If seller_profile_image / ownerPhotoUrl was updated on shop, sync it to Postgres seller_users
    if (setPayload.seller_profile_image || setPayload.ownerPhotoUrl) {
      const photoVal = setPayload.seller_profile_image || setPayload.ownerPhotoUrl;
      pgPool.query(
        `UPDATE seller_users
         SET seller_profile_image = $1, profile_photo_url = $1, updated_at = NOW(), seller_updated_at = NOW()
         WHERE user_id = $2 OR seller_id = $3`,
        [photoVal, userId, resolvedSellerId]
      ).catch((err) => {
        console.warn('[User Sync] Could not sync ownerPhotoUrl to Postgres seller_users:', err.message);
      });
    }

    return updatedShop?.toObject ? updatedShop.toObject() : updatedShop;
  }

  async updateSellerShopStatus(userId, sellerId, status) {
    const resolvedSellerId = await this.resolveSellerIdByUserId(userId, sellerId || userId);
    const existingShop = await this.findShopByUserId(userId, resolvedSellerId);
    if (!existingShop) {
      return null;
    }

    const updatedShop = await SellerShop.findOneAndUpdate(
      { $or: [{ seller_id: resolvedSellerId }, { sellerId: resolvedSellerId }] },
      {
        $set: {
          shop_status: status,
          status,
          updatedAt: new Date()
        }
      },
      { returnDocument: 'after' }
    );

    return updatedShop?.toObject ? updatedShop.toObject() : updatedShop;
  }

  async findBusinessDetailsBySellerId(sellerId) {
    const { rows } = await pgPool.query(
      `SELECT * FROM seller_business_details
       WHERE seller_id = $1
       LIMIT 1`,
      [sellerId]
    );

    return rows[0] || null;
  }

  async upsertBusinessDetails(sellerId, businessDetail) {
    const { rows } = await pgPool.query(
      `INSERT INTO seller_business_details (seller_id, business_detail)
       VALUES ($1, $2::jsonb)
       ON CONFLICT (seller_id)
       DO UPDATE SET business_detail = COALESCE(seller_business_details.business_detail, '{}'::jsonb) || EXCLUDED.business_detail, updated_at = NOW()
       RETURNING *`,
      [sellerId, JSON.stringify(businessDetail || {})]
    );

    return rows[0] || null;
  }

  async deleteBusinessDetailsBySellerId(sellerId) {
    const { rowCount } = await pgPool.query(
      `DELETE FROM seller_business_details
       WHERE seller_id = $1`,
      [sellerId]
    );

    return rowCount > 0;
  }
}
