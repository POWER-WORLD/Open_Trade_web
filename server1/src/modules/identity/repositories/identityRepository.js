import { pgPool } from '../../../config/postgres.js';
import { AppError } from '../../../shared/base/AppError.js';
import { delByPrefix, delCached, withCache } from '../../../utils/cacheService.js';
import { SellerShop } from '../../account/entities/SellerShopEntity.js';
import {
  normalizeRequiredCategories,
  normalizeSubcategories
} from '../../../shared/utils/taxonomyHelper.js';

const AUTH_USER_COLUMNS =
  'user_id, seller_id, full_name, seller_full_name, email, seller_email, phone, seller_phone_number, password_hash, seller_password_hash, email_verified, phone_verified, profile_photo_url, seller_profile_image, date_of_birth, gender, nationality, seller_account_status, seller_verification_status, created_at, updated_at';

const SELLER_ID_TTL_SECONDS = 300;
const SHOP_TTL_SECONDS = 120;

const slugifyShopName = (text) =>
  String(text || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'shop';

export class IdentityRepository {
  constructor({ dbPool = pgPool, sellerShopModel = SellerShop } = {}) {
    this.pgPool = dbPool;
    this.SellerShop = sellerShopModel;
  }

  async resolveSellerIdByUserId(user_id, fallback_seller_id = user_id) {
    if (!user_id) {
      return fallback_seller_id || user_id;
    }

    return withCache(`seller1:v1:identity:sellerId:${user_id}`, SELLER_ID_TTL_SECONDS, async () => {
      const { rows } = await this.pgPool.query(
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
      await this.pgPool.query(
        `UPDATE seller_users
         SET seller_id = $2, updated_at = NOW()
         WHERE user_id = $1
           AND (seller_id IS NULL OR BTRIM(seller_id) = '')`,
        [user_id, row.user_id]
      );

      return row.user_id;
    });
  }

  async findUserByEmailOrPhone(emailOrPhone) {
    const trimmed = String(emailOrPhone || '').trim();
    const { rows } = await this.pgPool.query(
      `SELECT ${AUTH_USER_COLUMNS} FROM seller_users WHERE LOWER(email) = LOWER($1) OR phone = $2 LIMIT 1`,
      [trimmed, trimmed]
    );
    return rows[0] || null;
  }

  async findUserByEmail(email) {
    const trimmed = String(email || '').trim();
    const { rows } = await this.pgPool.query(
      `SELECT ${AUTH_USER_COLUMNS} FROM seller_users WHERE LOWER(email) = LOWER($1) LIMIT 1`,
      [trimmed]
    );
    return rows[0] || null;
  }

  async findUserByPhone(phone) {
    const { rows } = await this.pgPool.query(
      `SELECT ${AUTH_USER_COLUMNS} FROM seller_users WHERE phone = $1 LIMIT 1`,
      [phone]
    );
    return rows[0] || null;
  }

  async findUserByUserId(userId) {
    const { rows } = await this.pgPool.query(
      `SELECT ${AUTH_USER_COLUMNS} FROM seller_users WHERE user_id = $1 LIMIT 1`,
      [userId]
    );
    return rows[0] || null;
  }

  async updateUserPasswordHash(userId, passwordHash) {
    const { rows } = await this.pgPool.query(
      `UPDATE seller_users
       SET password_hash = $2, seller_password_hash = $2, updated_at = NOW(), seller_updated_at = NOW()
       WHERE user_id = $1
       RETURNING ${AUTH_USER_COLUMNS}`,
      [userId, passwordHash]
    );

    await delByPrefix(`seller1:v1:user:owner:${userId}`);
    return rows[0] || null;
  }

  /**
   * Atomically creates both the PostgreSQL seller_users row and MongoDB SellerShop document
   * inside a PostgreSQL transaction with uniqueness re-checks and compensating rollback.
   */
  async createVerifiedSellerAccountAndShop({
    user_id,
    seller_id = user_id,
    shop_id,
    seller_full_name,
    seller_email,
    seller_phone_number = null,
    seller_password_hash,
    email_verified = true,
    phone_verified = false,
    shop_name,
    shop_type = 'goods',
    categories = [],
    subcategories = []
  }) {
    const normalizedEmail = String(seller_email || '').trim().toLowerCase();
    const normalizedPhone = typeof seller_phone_number === 'string' && seller_phone_number.trim()
      ? seller_phone_number.trim()
      : null;
    const resolvedSellerId = seller_id || user_id;
    const normalizedCategories = normalizeRequiredCategories(categories);
    const normalizedSubcategories = normalizeSubcategories(subcategories);
    const resolvedShopSlug = `${slugifyShopName(shop_name)}-${String(shop_id).slice(-6)}`;
    const verificationStatus = email_verified ? 'verified' : 'unverified';

    const client = await this.pgPool.connect();
    let createdShopRecord = false;

    try {
      await client.query('BEGIN');

      const existingEmailRes = await client.query(
        'SELECT user_id FROM seller_users WHERE LOWER(email) = LOWER($1) LIMIT 1',
        [normalizedEmail]
      );
      if (existingEmailRes.rows.length > 0) {
        throw new AppError(409, 'Email already registered');
      }

      if (normalizedPhone) {
        const existingPhoneRes = await client.query(
          'SELECT user_id FROM seller_users WHERE phone = $1 LIMIT 1',
          [normalizedPhone]
        );
        if (existingPhoneRes.rows.length > 0) {
          throw new AppError(409, 'Phone already registered');
        }
      }

      const { rows } = await client.query(
        `INSERT INTO seller_users (
           user_id, seller_id, seller_full_name, full_name,
           seller_email, email, seller_phone_number, phone,
           seller_password_hash, password_hash, email_verified, phone_verified,
           seller_account_status, seller_verification_status
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 'active', $13)
         RETURNING ${AUTH_USER_COLUMNS}`,
        [
          user_id,
          resolvedSellerId,
          seller_full_name,
          seller_full_name,
          normalizedEmail,
          normalizedEmail,
          normalizedPhone,
          normalizedPhone,
          seller_password_hash,
          seller_password_hash,
          Boolean(email_verified),
          Boolean(phone_verified),
          verificationStatus
        ]
      );

      const createdShop = await this.SellerShop.create({
        shop_id,
        seller_id: resolvedSellerId,
        user_id,
        seller_full_name,
        shop_name,
        shop_slug: resolvedShopSlug,
        shop_type: shop_type || 'goods',
        shop_status: 'active',
        shop_visibility: 'public',
        business_email: normalizedEmail,
        business_phone: normalizedPhone,
        categories: normalizedCategories,
        subcategories: normalizedSubcategories
      });
      createdShopRecord = true;

      await client.query('COMMIT');

      await Promise.all([
        delCached(`seller1:v1:identity:sellerId:${user_id}`),
        delByPrefix(`seller1:v1:user:owner:${user_id}`),
        delByPrefix('seller1:v1:shop:')
      ]);

      return {
        user: rows[0],
        shop: createdShop?.toObject ? createdShop.toObject() : createdShop
      };
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});

      if (createdShopRecord) {
        await this.SellerShop.deleteOne({ shop_id }).catch((cleanupErr) => {
          console.error('[IdentityRepository] Compensating Mongo shop cleanup failed:', cleanupErr?.message || cleanupErr);
        });
      }

      if (error?.code === '23505') {
        const constraint = String(error.constraint || error.detail || '').toLowerCase();
        if (constraint.includes('phone')) {
          throw new AppError(409, 'Phone already registered');
        }
        throw new AppError(409, 'Email already registered');
      }

      throw error;
    } finally {
      client.release();
    }
  }

  async findShopByUserId(userId, seller_id = userId, options = {}) {
    const resolvedSellerId = options?.skipSellerIdResolution
      ? (seller_id || userId)
      : await this.resolveSellerIdByUserId(userId, seller_id || userId);

    return withCache(`seller1:v1:shop:user:${userId}:seller:${resolvedSellerId}`, SHOP_TTL_SECONDS, async () => {
      const shopFromMongo = await this.SellerShop.findOne({
        $or: [
          { seller_id: resolvedSellerId },
          { user_id: userId }
        ]
      }).lean();
      return shopFromMongo || null;
    });
  }

  async setUserVerificationFlags({ userId, emailVerified, phoneVerified }) {
    const { rows } = await this.pgPool.query(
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
       RETURNING ${AUTH_USER_COLUMNS}`,
      [userId, emailVerified ?? null, phoneVerified ?? null]
    );
    await delByPrefix(`seller1:v1:user:owner:${userId}`);
    return rows[0] || null;
  }

  async updateUserEmail(userId, newEmail) {
    const { rows } = await this.pgPool.query(
      `UPDATE seller_users
       SET email = $2, seller_email = $2, email_verified = TRUE, seller_verification_status = 'verified', updated_at = NOW(), seller_updated_at = NOW()
       WHERE user_id = $1
       RETURNING ${AUTH_USER_COLUMNS}`,
      [userId, newEmail]
    );
    await delByPrefix(`seller1:v1:user:owner:${userId}`);
    return rows[0] || null;
  }

  async updateUserPhone(userId, newPhone) {
    const { rows } = await this.pgPool.query(
      `UPDATE seller_users
       SET phone = $2, seller_phone_number = $2, phone_verified = TRUE, updated_at = NOW(), seller_updated_at = NOW()
       WHERE user_id = $1
       RETURNING ${AUTH_USER_COLUMNS}`,
      [userId, newPhone]
    );
    await delByPrefix(`seller1:v1:user:owner:${userId}`);
    return rows[0] || null;
  }
}
