import { pgPool } from '../../../config/postgres.js';
import {
  SellerShop,
  normalizeShopTaxonomyFields,
  toLegacyShopRow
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
      userId,
      sellerId,
      fullName,
      email,
      phone,
      passwordHash,
      emailVerified = false,
      phoneVerified = false
    } = userData;

    const { rows } = await pgPool.query(
      `INSERT INTO seller_users (user_id, seller_id, full_name, email, phone, password_hash, email_verified, phone_verified)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       RETURNING *`,
      [userId, sellerId || userId, fullName, email, phone, passwordHash, emailVerified, phoneVerified]
    );

    return rows[0];
  }

  async createSellerShop(shopData) {
    const {
      shopId,
      userId,
      sellerId,
      spaceName,
      spaceType,
      categories,
      subcategories,
      businessEmail,
      businessPhone
    } = shopData;

    const resolvedSellerId = await this.resolveSellerIdByUserId(userId, sellerId || userId);
    const taxonomy = normalizeShopTaxonomyFields({ categories, subcategories });

    const createdShop = await SellerShop.findOneAndUpdate(
      { sellerId: resolvedSellerId },
      {
        $set: {
          sellerId: resolvedSellerId,
          shopId,
          spaceName,
          spaceType,
          categories: taxonomy.categories,
          subcategories: taxonomy.subcategories,
          businessEmail: businessEmail || null,
          businessPhone: businessPhone || null
        }
      },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    );

    return toLegacyShopRow(createdShop);
  }

  async findShopByUserId(userId, sellerId = userId) {
    const resolvedSellerId = await this.resolveSellerIdByUserId(userId, sellerId || userId);
    const shopFromMongo = await SellerShop.findOne({ sellerId: resolvedSellerId }).lean();
    if (shopFromMongo) {
      return toLegacyShopRow(shopFromMongo);
    }

    return null;
  }

  async setUserVerificationFlags({ userId, emailVerified, phoneVerified }) {
    const { rows } = await pgPool.query(
      `UPDATE seller_users
       SET
         email_verified = COALESCE($2, email_verified),
         phone_verified = COALESCE($3, phone_verified),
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
       SET email = $2, email_verified = TRUE, updated_at = NOW()
       WHERE user_id = $1
       RETURNING *`,
      [userId, newEmail]
    );
    return rows[0] || null;
  }

  async updateUserPhone(userId, newPhone) {
    const { rows } = await pgPool.query(
      `UPDATE seller_users
       SET phone = $2, phone_verified = TRUE, updated_at = NOW()
       WHERE user_id = $1
       RETURNING *`,
      [userId, newPhone]
    );
    return rows[0] || null;
  }
}
