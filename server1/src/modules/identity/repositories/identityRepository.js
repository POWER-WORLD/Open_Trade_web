import { pgPool } from '../../../config/postgres.js';
import {
  SellerShop,
  normalizeShopTaxonomyFields
} from '../../account/entities/SellerShopEntity.js';

export class IdentityRepository {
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

  async findUserByEmailOrPhone(emailOrPhone) {
    const { rows } = await pgPool.query(
      `SELECT * FROM seller_users WHERE email = $1 OR phone = $1 LIMIT 1`,
      [emailOrPhone]
    );
    return rows[0] || null;
  }

  async findUserByEmail(email) {
    const { rows } = await pgPool.query(`SELECT * FROM seller_users WHERE email = $1 LIMIT 1`, [email]);
    return rows[0] || null;
  }

  async findUserByPhone(phone) {
    const { rows } = await pgPool.query(`SELECT * FROM seller_users WHERE phone = $1 LIMIT 1`, [phone]);
    return rows[0] || null;
  }

  async findUserByUserId(userId) {
    const { rows } = await pgPool.query(`SELECT * FROM seller_users WHERE user_id = $1 LIMIT 1`, [userId]);
    return rows[0] || null;
  }

  async updateUserPasswordHash(userId, passwordHash) {
    const { rows } = await pgPool.query(
      `UPDATE seller_users
       SET password_hash = $2, updated_at = NOW()
       WHERE user_id = $1
       RETURNING *`,
      [userId, passwordHash]
    );

    return rows[0] || null;
  }

  async createSellerUser(userData) {
    const {
      user_id,
      seller_id = user_id,
      seller_full_name,
      seller_email,
      seller_phone_number,
      seller_password_hash,
      email_verified = false,
      phone_verified = false
    } = userData;

    const resolvedUserId = user_id;
    const resolvedSellerId = seller_id || resolvedUserId;
    const resolvedFullName = seller_full_name;
    const resolvedEmail = seller_email;
    const resolvedPhone = seller_phone_number;
    const resolvedPasswordHash = seller_password_hash;
    const resolvedEmailVerified = Boolean(email_verified);
    const resolvedPhoneVerified = Boolean(phone_verified);

    const { rows } = await pgPool.query(
      `INSERT INTO seller_users (
         user_id, seller_id, seller_full_name, full_name,
         seller_email, email, seller_phone_number, phone,
         seller_password_hash, password_hash, email_verified, phone_verified,
         seller_account_status, seller_verification_status
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 'active', 'unverified')
       RETURNING *`,
      [
        resolvedUserId,
        resolvedSellerId,
        resolvedFullName,
        resolvedFullName,
        resolvedEmail,
        resolvedEmail,
        resolvedPhone,
        resolvedPhone,
        resolvedPasswordHash,
        resolvedPasswordHash,
        resolvedEmailVerified,
        resolvedPhoneVerified
      ]
    );

    return rows[0];
  }

  async createSellerShop(shopData) {
    const {
      shop_id,
      user_id,
      seller_id,
      shop_name,
      shop_type,
      categories,
      subcategories,
      business_email,
      business_phone
    } = shopData;

    const resolvedShopId = shop_id;
    const resolvedUserId = user_id;
    const resolvedSellerId = await this.resolveSellerIdByUserId(resolvedUserId, seller_id || resolvedUserId);
    const resolvedShopName = shop_name || shopData.spaceName || shopData.space_name;
    const resolvedShopType = shop_type || shopData.space_type || shopData.spaceType || 'goods';
    const resolvedBusinessEmail = business_email || shopData.businessEmail || shopData.shop_email;
    const resolvedBusinessPhone = business_phone || shopData.businessPhone || shopData.shop_phone_number;
    const taxonomy = normalizeShopTaxonomyFields({ categories, subcategories });

    const createdShop = await SellerShop.findOneAndUpdate(
      { $or: [{ seller_id: resolvedSellerId }, { sellerId: resolvedSellerId }, { user_id: resolvedUserId }, { userId: resolvedUserId }] },
      {
        $set: {
          shop_id: resolvedShopId,
          seller_id: resolvedSellerId,
          shopId: resolvedShopId,
          sellerId: resolvedSellerId,
          user_id: resolvedUserId,
          userId: resolvedUserId,
          shop_name: resolvedShopName,
          spaceName: resolvedShopName,
          space_name: resolvedShopName,
          shop_type: resolvedShopType,
          space_type: resolvedShopType,
          spaceType: resolvedShopType,
          shop_status: 'active',
          status: 'active',
          shop_visibility: 'public',
          business_email: resolvedBusinessEmail || null,
          businessEmail: resolvedBusinessEmail || null,
          shop_email: resolvedBusinessEmail || null,
          business_phone: resolvedBusinessPhone || null,
          businessPhone: resolvedBusinessPhone || null,
          shop_phone_number: resolvedBusinessPhone || null,
          categories: taxonomy.categories,
          subcategories: taxonomy.subcategories
        }
      },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    );

    return createdShop?.toObject ? createdShop.toObject() : createdShop;
  }

  async findShopByUserId(userId, sellerId = userId) {
    const resolvedSellerId = await this.resolveSellerIdByUserId(userId, sellerId || userId);
    const shopFromMongo = await SellerShop.findOne({
      $or: [
        { seller_id: resolvedSellerId },
        { sellerId: resolvedSellerId },
        { user_id: userId },
        { userId: userId }
      ]
    }).lean();
    if (shopFromMongo) {
      return shopFromMongo;
    }

    return null;
  }

  async setUserVerificationFlags({ userId, emailVerified, phoneVerified }) {
    const { rows } = await pgPool.query(
      `UPDATE seller_users
       SET
         email_verified = COALESCE($2, email_verified),
         phone_verified = COALESCE($3, phone_verified),
         seller_verification_status = CASE
           WHEN COALESCE($2, email_verified) = TRUE THEN 'verified'
           ELSE seller_verification_status
         END,
         updated_at = NOW()
       WHERE user_id = $1
       RETURNING *`,
      [userId, emailVerified ?? null, phoneVerified ?? null]
    );
    return rows[0] || null;
  }

  async updateUserEmail(userId, newEmail) {
    const { rows } = await pgPool.query(
      `UPDATE seller_users
       SET email = $2, seller_email = $2, email_verified = TRUE, seller_verification_status = 'verified', updated_at = NOW(), seller_updated_at = NOW()
       WHERE user_id = $1
       RETURNING *`,
      [userId, newEmail]
    );
    return rows[0] || null;
  }

  async updateUserPhone(userId, newPhone) {
    const { rows } = await pgPool.query(
      `UPDATE seller_users
       SET phone = $2, seller_phone_number = $2, phone_verified = TRUE, updated_at = NOW(), seller_updated_at = NOW()
       WHERE user_id = $1
       RETURNING *`,
      [userId, newPhone]
    );
    return rows[0] || null;
  }
}
