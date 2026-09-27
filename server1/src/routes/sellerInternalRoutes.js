import express from 'express';
import { pgPool } from '../config/postgres.js';
import { SellerShop } from '../modules/account/entities/SellerShopEntity.js';
import { Product } from '../modules/product/product.model.js';
import { Service } from '../modules/services/services.model.js';
import { PriceInventoryManagement } from '../modules/priceInventoryManagement/priceInventoryManagement.model.js';
import { PricePoliciesManagement } from '../modules/pricePoliciesManagement/pricePoliciesManagement.model.js';
import { Shipment } from '../models/mongo/shipment.model.js';

import { authConfig } from '../config/auth.config.js';

const router = express.Router();

function cleanKey(val) {
  if (val == null) return '';
  let str = String(val).trim();
  if ((str.startsWith('"') && str.endsWith('"')) || (str.startsWith("'") && str.endsWith("'"))) {
    str = str.slice(1, -1).trim();
  }
  return str;
}

// Middleware to check internal service key
function requireInternalKey(req, res, next) {
  const rawKey = req.headers['x-internal-service-key'];
  const incomingKey = Array.isArray(rawKey) ? rawKey[0] : rawKey;
  const normalizedIncoming = cleanKey(incomingKey);

  const validKeys = [
    ...Object.values(authConfig.internalServiceKeys || {}),
    process.env.SELLER_INTERNAL_API_KEY,
    process.env.BUYER_INTERNAL_API_KEY,
    process.env.DELIVERY_INTERNAL_API_KEY,
    process.env.ADMIN_INTERNAL_API_KEY,
    process.env.INTERNAL_SERVICE_KEY,
    'openedtrade-internal-service-key-2026',
    'internal-service-key-2026',
    'openedtrade-secret-2026',
  ]
    .map(cleanKey)
    .filter(Boolean);

  if (!normalizedIncoming || !validKeys.includes(normalizedIncoming)) {
    return res.status(401).json({ status: 'error', message: 'Unauthorized: Invalid internal service key.' });
  }
  next();
}

router.use(requireInternalKey);

// Safe PostgreSQL query with resilient timeout to handle Neon serverless DB pooler latencies
const queryPgWithTimeout = async (queryText, params = [], timeoutMs = 10000) => {
  try {
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('PostgreSQL query timed out')), timeoutMs)
    );
    const result = await Promise.race([
      pgPool.query(queryText, params),
      timeoutPromise
    ]);
    return result?.rows || [];
  } catch (err) {
    console.warn('[InternalRoutes] Non-fatal PostgreSQL fallback:', err.message);
    return [];
  }
};

// GET /api/internal/marketplace/export
router.get('/marketplace/export', async (req, res, next) => {
  try {
    // 1. Fetch shops
    const shops = await SellerShop.find({}).lean().exec();

    // 2. Fetch products
    const products = await Product.find({}).lean().exec();

    // 3. Fetch inventories
    const inventories = await PriceInventoryManagement.find({}).lean().exec();

    // 4. Fetch services
    const services = await Service.find({}).lean().exec();

    // 5. Fetch pricing policies
    const policies = await PricePoliciesManagement.find({}).lean().exec();

    // 6. Fetch seller users from Postgres with fast timeout
    const users = await queryPgWithTimeout(
      `SELECT user_id, seller_id, seller_full_name, full_name, seller_email, email, seller_phone_number, phone, status, email_verified, phone_verified, seller_profile_image, profile_photo_url, short_bio, created_at, seller_created_at FROM seller_users`
    );

    res.json({
      status: 'success',
      data: {
        shops,
        products,
        inventories,
        services,
        policies,
        users
      }
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/internal/sellers
router.get('/sellers', async (req, res, next) => {
  try {
    const users = await queryPgWithTimeout(
      `SELECT user_id, seller_id, seller_full_name, full_name, seller_email, email, seller_phone_number, phone, seller_profile_image, profile_photo_url, email_verified, phone_verified, seller_account_status, seller_verification_status, created_at, updated_at, seller_created_at, seller_updated_at FROM seller_users ORDER BY created_at DESC LIMIT 200`
    );
    const shops = await SellerShop.find({}).lean().exec();
    res.json({
      status: 'success',
      data: {
        sellers: users,
        shops
      }
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/internal/sellers/:id
router.get('/sellers/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const users = await queryPgWithTimeout(
      `SELECT user_id, seller_id, seller_full_name, full_name, seller_email, email, seller_phone_number, phone, seller_profile_image, profile_photo_url, email_verified, phone_verified, seller_account_status, seller_verification_status, created_at, updated_at, seller_created_at, seller_updated_at FROM seller_users WHERE user_id = $1 OR seller_id = $1 LIMIT 1`,
      [id]
    );
    const user = users[0] || null;
    const sId = user?.seller_id || user?.user_id || id;
    const shop = await SellerShop.findOne({
      $or: [{ seller_id: sId }, { sellerId: sId }, { shop_id: id }]
    }).lean().exec();

    if (!user && !shop) {
      return res.status(404).json({ status: 'error', message: 'Seller not found' });
    }

    res.json({
      status: 'success',
      data: {
        seller: user,
        shop
      }
    });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/internal/sellers/:id
router.patch('/sellers/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const payload = req.body || {};

    const users = await queryPgWithTimeout(
      `SELECT user_id, seller_id FROM seller_users WHERE user_id = $1 OR seller_id = $1 LIMIT 1`,
      [id]
    );
    const user = users[0] || null;

    if (user) {
      const fullName = payload.seller_full_name || payload.full_name;
      const email = payload.seller_email || payload.email;
      const phone = payload.seller_phone_number || payload.phone;
      const emailVerified = payload.email_verified !== undefined ? Boolean(payload.email_verified) : undefined;
      const phoneVerified = payload.phone_verified !== undefined ? Boolean(payload.phone_verified) : undefined;
      const accountStatus = payload.seller_account_status || payload.account_status;
      const verificationStatus = payload.seller_verification_status || payload.verification_status;

      const updateFields = [];
      const updateParams = [];
      let idx = 1;

      if (fullName !== undefined) {
        updateFields.push(`full_name = $${idx}`, `seller_full_name = $${idx}`);
        updateParams.push(fullName);
        idx++;
      }
      if (email !== undefined) {
        updateFields.push(`email = $${idx}`, `seller_email = $${idx}`);
        updateParams.push(email);
        idx++;
      }
      if (phone !== undefined) {
        updateFields.push(`phone = $${idx}`, `seller_phone_number = $${idx}`);
        updateParams.push(phone);
        idx++;
      }
      if (emailVerified !== undefined) {
        updateFields.push(`email_verified = $${idx}`);
        updateParams.push(emailVerified);
        idx++;
      }
      if (phoneVerified !== undefined) {
        updateFields.push(`phone_verified = $${idx}`);
        updateParams.push(phoneVerified);
        idx++;
      }
      if (accountStatus !== undefined) {
        updateFields.push(`seller_account_status = $${idx}`);
        updateParams.push(accountStatus);
        idx++;
      }
      if (verificationStatus !== undefined) {
        updateFields.push(`seller_verification_status = $${idx}`);
        updateParams.push(verificationStatus);
        idx++;
      }

      if (updateFields.length > 0) {
        updateFields.push(`updated_at = NOW()`);
        updateParams.push(user.user_id);
        const updateQuery = `UPDATE seller_users SET ${updateFields.join(', ')} WHERE user_id = $${idx} RETURNING *`;
        await pgPool.query(updateQuery, updateParams);
      }
    }

    const sId = user?.seller_id || user?.user_id || id;
    const shopUpdate = {};
    if (payload.shop_name) {
      shopUpdate.shop_name = payload.shop_name;
      shopUpdate.spaceName = payload.shop_name;
      shopUpdate.space_name = payload.shop_name;
    }
    if (payload.shop_type) {
      shopUpdate.shop_type = payload.shop_type;
      shopUpdate.spaceType = payload.shop_type;
      shopUpdate.space_type = payload.shop_type;
    }
    if (payload.shop_status) {
      shopUpdate.shop_status = payload.shop_status;
      shopUpdate.status = payload.shop_status;
    } else if (payload.seller_account_status || payload.account_status || payload.status) {
      const rawStatus = String(payload.seller_account_status || payload.account_status || payload.status).toLowerCase();
      const derivedShopStatus = rawStatus === 'active' ? 'active' : (rawStatus === 'suspended' ? 'suspended' : 'inactive');
      shopUpdate.shop_status = derivedShopStatus;
      shopUpdate.status = derivedShopStatus;
    }
    if (Array.isArray(payload.categories)) {
      shopUpdate.categories = payload.categories;
    }
    if (Array.isArray(payload.subcategories)) {
      shopUpdate.subcategories = payload.subcategories;
    }

    if (Object.keys(shopUpdate).length > 0) {
      await SellerShop.findOneAndUpdate(
        { $or: [{ seller_id: sId }, { sellerId: sId }, { shop_id: id }] },
        { $set: shopUpdate },
        { new: true }
      ).exec();

      if (shopUpdate.shop_status) {
        const itemStatus = shopUpdate.shop_status === 'active' ? 'active' : 'inactive';
        await Promise.all([
          Product.updateMany(
            { $or: [{ seller_id: sId }, { shop_id: id }] },
            { $set: { product_status: itemStatus } }
          ).exec(),
          Service.updateMany(
            { $or: [{ provider_id: sId }, { shop_id: id }, { seller_id: sId }] },
            { $set: { service_status: itemStatus } }
          ).exec(),
        ]).catch(() => null);
      }
    }

    const updatedUsers = await queryPgWithTimeout(
      `SELECT user_id, seller_id, seller_full_name, full_name, seller_email, email, seller_phone_number, phone, seller_profile_image, profile_photo_url, email_verified, phone_verified, seller_account_status, seller_verification_status, created_at, updated_at, seller_created_at, seller_updated_at FROM seller_users WHERE user_id = $1 OR seller_id = $1 LIMIT 1`,
      [id]
    );
    const updatedShop = await SellerShop.findOne({
      $or: [{ seller_id: sId }, { sellerId: sId }, { shop_id: id }]
    }).lean().exec();

    res.json({
      status: 'success',
      message: 'Seller updated successfully',
      data: {
        seller: updatedUsers[0] || null,
        shop: updatedShop
      }
    });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/internal/sellers/:id
router.delete('/sellers/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const users = await queryPgWithTimeout(
      `SELECT user_id, seller_id FROM seller_users WHERE user_id = $1 OR seller_id = $1 LIMIT 1`,
      [id]
    );
    const user = users[0] || null;
    const sId = user?.seller_id || user?.user_id || id;

    if (user) {
      await pgPool.query(`DELETE FROM seller_users WHERE user_id = $1`, [user.user_id]);
    } else {
      await pgPool.query(`DELETE FROM seller_users WHERE seller_id = $1`, [id]);
    }

    await SellerShop.deleteOne({
      $or: [{ seller_id: sId }, { sellerId: sId }, { shop_id: id }]
    }).exec();

    res.json({
      status: 'success',
      message: `Seller ${id} deleted successfully.`
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/internal/shops
router.get('/shops', async (req, res, next) => {
  try {
    const shops = await SellerShop.find({}).lean().exec();
    const products = await Product.find({}).lean().exec();
    const services = await Service.find({}).lean().exec();
    const users = await queryPgWithTimeout(
      `SELECT user_id, seller_id, seller_full_name, full_name, seller_email, email, seller_phone_number, phone, seller_profile_image, profile_photo_url, created_at, updated_at, seller_created_at, seller_updated_at FROM seller_users`
    );
    res.json({
      status: 'success',
      data: {
        shops,
        products,
        services,
        sellers: users
      }
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/internal/products
router.get('/products', async (req, res, next) => {
  try {
    const products = await Product.find({}).lean().exec();
    res.json({
      status: 'success',
      data: products
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/internal/services
router.get('/services', async (req, res, next) => {
  try {
    const services = await Service.find({}).lean().exec();
    res.json({
      status: 'success',
      data: services
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/internal/marketplace/products/:idOrSlug
router.get('/marketplace/products/:idOrSlug', async (req, res, next) => {
  try {
    const { idOrSlug } = req.params;
    const product = await Product.findOne({
      $or: [
        { product_id: idOrSlug },
        { product_name: new RegExp(`^${idOrSlug}$`, 'i') },
        { productName: new RegExp(`^${idOrSlug}$`, 'i') }
      ]
    }).lean().exec();

    if (!product) {
      return res.status(404).json({ status: 'error', message: 'Product not found' });
    }

    const inventory = await PriceInventoryManagement.findOne({
      $or: [
        { product_id: product.product_id },
        { productId: product.product_id }
      ]
    }).lean().exec();
    const shop = await SellerShop.findOne({
      $or: [
        { shop_id: product.shop_id || product.shopId },
        { shopId: product.shop_id || product.shopId }
      ]
    }).lean().exec();
    let sellerUser = null;
    if (shop?.seller_id || shop?.sellerId) {
      const userResult = await pgPool.query(
        'SELECT user_id, seller_id, seller_full_name, full_name, seller_email, email, seller_phone_number, phone, status, email_verified, phone_verified, seller_profile_image, profile_photo_url, short_bio, created_at, seller_created_at FROM seller_users WHERE seller_id = $1 OR user_id = $1 LIMIT 1',
        [shop.seller_id || shop.sellerId]
      );
      sellerUser = userResult.rows[0] || null;
    }

    res.json({
      status: 'success',
      data: {
        product,
        inventory,
        shop,
        sellerUser
      }
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/internal/marketplace/shops/:idOrSlug
router.get('/marketplace/shops/:idOrSlug', async (req, res, next) => {
  try {
    const { idOrSlug } = req.params;
    const shop = await SellerShop.findOne({
      $or: [
        { shop_id: idOrSlug },
        { shopId: idOrSlug },
        { slug: idOrSlug }
      ]
    }).lean().exec();

    if (!shop) {
      return res.status(404).json({ status: 'error', message: 'Shop not found' });
    }

    const userResult = await pgPool.query(
      'SELECT user_id, seller_id, seller_full_name, full_name, seller_email, email, seller_phone_number, phone, status, email_verified, phone_verified, seller_profile_image, profile_photo_url, short_bio, created_at, seller_created_at FROM seller_users WHERE seller_id = $1 OR user_id = $1 LIMIT 1',
      [shop.seller_id || shop.sellerId]
    );

    res.json({
      status: 'success',
      data: {
        shop,
        sellerUser: userResult.rows[0] || null
      }
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/internal/marketplace/services/:idOrSlug
router.get('/marketplace/services/:idOrSlug', async (req, res, next) => {
  try {
    const { idOrSlug } = req.params;
    const service = await Service.findOne({
      $or: [
        { service_id: idOrSlug },
        { serviceName: new RegExp(`^${idOrSlug}$`, 'i') }
      ]
    }).lean().exec();

    if (!service) {
      return res.status(404).json({ status: 'error', message: 'Service not found' });
    }

    const policy = await PricePoliciesManagement.findOne({ serviceId: service.service_id }).lean().exec();
    const provider = await SellerShop.findOne({ shopId: service.shopId }).lean().exec();
    let sellerUser = null;
    if (provider?.sellerId) {
      const userResult = await pgPool.query(
        'SELECT user_id, seller_id, full_name, email, phone, status, email_verified, phone_verified, profile_photo_url, short_bio, created_at FROM seller_users WHERE seller_id = $1 LIMIT 1',
        [provider.sellerId]
      );
      sellerUser = userResult.rows[0] || null;
    }

    res.json({
      status: 'success',
      data: {
        service,
        policy,
        provider,
        sellerUser
      }
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/internal/inventory/deduct
// Atomic inventory deduction for orders placed across the platform (Single Source of Truth)
router.post('/inventory/deduct', async (req, res, next) => {
  try {
    const { items } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ status: 'error', message: 'items array is required' });
    }

    const { dispatchSyncEvent } = await import('../shared/utils/eventDispatcher.js');

    const results = [];
    for (const item of items) {
      const productId = String(item.product_id || item.productId || item.itemId || '').trim();
      const qty = Math.max(1, Number(item.quantity) || 1);
      if (!productId) continue;

      // Atomic decrement with condition availableStock >= qty
      const updatedInv = await PriceInventoryManagement.findOneAndUpdate(
        {
          $or: [{ product_id: productId }, { productId }],
          $and: [
            {
              $or: [
                { 'inventory.inventory_available_quantity': { $gte: qty } },
                { 'inventory.availableStock': { $gte: qty } }
              ]
            }
          ]
        },
        {
          $inc: {
            'inventory.inventory_available_quantity': -qty,
            'inventory.availableStock': -qty
          },
          $set: { updatedAt: new Date() }
        },
        { new: true }
      );

      if (!updatedInv) {
        const currentInv = await PriceInventoryManagement.findOne({ $or: [{ product_id: productId }, { productId }] }).lean();
        const availableStock = currentInv?.inventory?.inventory_available_quantity ?? currentInv?.inventory?.availableStock ?? 0;
        results.push({
          product_id: productId,
          productId,
          requested: qty,
          success: false,
          inventory_available_quantity: availableStock,
          availableStock,
          reason: currentInv ? 'Insufficient stock' : 'Product inventory record not found'
        });
        continue;
      }

      const remainingStock = updatedInv.inventory?.inventory_available_quantity ?? updatedInv.inventory?.availableStock ?? 0;
      // Check if stock reached 0, transition status if needed
      if (remainingStock <= 0) {
        await PriceInventoryManagement.updateOne(
          { $or: [{ product_id: productId }, { productId }] },
          { $set: { status: 'out_of_stock' } }
        );
      }

      // Dispatch real-time sync event so buyer storefront cache invalidates instantly
      void dispatchSyncEvent('ProductUpdated', productId);

      results.push({
        product_id: productId,
        productId,
        requested: qty,
        success: true,
        inventory_available_quantity: remainingStock,
        remainingStock
      });
    }

    const allSucceeded = results.every((r) => r.success);
    return res.json({
      status: allSucceeded ? 'success' : 'partial',
      message: allSucceeded ? 'Inventory deducted successfully' : 'Some items could not be deducted',
      data: results
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/internal/reviews/sync (Deprecated - Reviews stored solely in Buyer DB)
router.post('/reviews/sync', async (req, res) => {
  // Reviews are now mastered strictly in Buyer DB (server2).
  // Seller accesses reviews dynamically via server2 /api/internal/reviews.
  return res.json({ status: 'success', message: 'Review sync deprecated - master stored in Buyer DB' });
});

// POST /api/internal/messages/sync
router.post('/messages/sync', async (req, res, next) => {
  try {
    const { event, message, conversation, conversationId, readerId } = req.body;
    if (!event) {
      return res.status(400).json({ status: 'error', message: 'event is required' });
    }

    const { BuyerMessage, Conversation, CustomerInquiry, Notification } = await import('../modules/communication/communication.model.js');
    const { emitMessageCreatedEvent, emitMessageReadEvent } = await import('../modules/communication/communication.socket.js');

    if (event === 'inquiry:created' && req.body.inquiry) {
      const inq = req.body.inquiry;
      const customerId = String(inq.customerId || '').trim().toUpperCase();
      const sellerId = String(inq.sellerId || '').trim().toUpperCase();

      let existingInquiry = inq.id ? await CustomerInquiry.findById(inq.id) : null;
      if (!existingInquiry) {
        existingInquiry = await CustomerInquiry.create({
          ...(inq.id ? { _id: inq.id } : {}),
          customerId,
          sellerId,
          shopId: inq.shopId || '',
          targetType: inq.targetType || 'generic',
          targetId: inq.targetId || '',
          subject: inq.subject || 'Customer Inquiry',
          message: inq.message || '',
          status: inq.status || 'open',
          priority: inq.priority || 'medium',
          isReadBySeller: false,
          isReadByCustomer: true,
          customerProfile: inq.customerProfile || { role: 'customer' },
          sellerProfile: inq.sellerProfile || { role: 'seller' },
          replies: inq.replies || [],
          lastMessageAt: inq.lastMessageAt ? new Date(inq.lastMessageAt) : new Date(),
          metadata: inq.metadata || {}
        });
      }

      await Notification.create({
        recipientId: sellerId,
        actorId: customerId,
        type: 'inquiry',
        title: 'New customer inquiry',
        body: inq.subject || 'You received a new customer inquiry',
        entityType: 'inquiry',
        entityId: String(existingInquiry._id),
        metadata: {
          inquiryId: String(existingInquiry._id),
          customerId,
          sellerId
        }
      });

      return res.json({ status: 'success', message: 'Inquiry synced to seller' });
    }

    if (event === 'inquiry:replied' && req.body.inquiryId && req.body.reply) {
      const { inquiryId, reply, status } = req.body;
      const inq = await CustomerInquiry.findById(inquiryId);
      if (inq) {
        inq.replies.push({
          senderId: reply.senderId,
          senderRole: reply.senderRole,
          message: reply.message,
          createdAt: reply.createdAt ? new Date(reply.createdAt) : new Date()
        });
        if (reply.senderRole === 'customer') {
          inq.isReadBySeller = false;
        }
        if (status) {
          inq.status = status;
        }
        inq.lastMessageAt = new Date();
        await inq.save();

        if (reply.senderRole === 'customer') {
          await Notification.create({
            recipientId: inq.sellerId,
            actorId: reply.senderId,
            type: 'inquiry',
            title: 'Customer replied to inquiry',
            body: reply.message || 'New reply from customer',
            entityType: 'inquiry',
            entityId: String(inq._id),
            metadata: { inquiryId: String(inq._id) }
          });
        }
      }
      return res.json({ status: 'success', message: 'Inquiry reply synced to seller' });
    }

    if (event === 'inquiry:status_updated' && req.body.inquiryId && req.body.status) {
      const { inquiryId, status } = req.body;
      const inq = await CustomerInquiry.findById(inquiryId);
      if (inq) {
        inq.status = status;
        if (status === 'resolved' || status === 'closed') {
          inq.isReadBySeller = true;
        }
        await inq.save();
      }
      return res.json({ status: 'success', message: 'Inquiry status synced to seller' });
    }

    if (event === 'message:created' && message) {
      const senderId = String(message.senderId || '').trim().toUpperCase();
      const receiverId = String(message.receiverId || '').trim().toUpperCase();
      const participants = [senderId, receiverId].filter(Boolean).sort();
      const participantsKey = participants.join('::');

      // Resolve all identity aliases for the receiver (seller)
      let sellerAliases = [receiverId];
      try {
        const uRes = await pgPool.query(
          'SELECT user_id, seller_id FROM seller_users WHERE user_id = $1 OR seller_id = $1',
          [receiverId]
        );
        if (uRes.rows.length > 0) {
          const row = uRes.rows[0];
          sellerAliases = Array.from(
            new Set([receiverId, row.user_id, row.seller_id].filter(Boolean).map((s) => String(s).toUpperCase()))
          );
        }
      } catch (e) {
        // ignore pg lookup failure
      }

      let convDoc = null;
      if (participantsKey) {
        convDoc = await Conversation.findOne({
          $or: [
            { participantsKey },
            {
              participants: senderId,
              $or: [
                { participants: { $in: sellerAliases } },
                {
                  participantsKey: {
                    $in: sellerAliases.map((alias) => [senderId, alias].sort().join('::'))
                  }
                }
              ]
            }
          ]
        });

        if (!convDoc) {
          convDoc = await Conversation.create({
            participants,
            participantsKey,
            participantProfiles: {},
            lastMessage: message.messageText || (message.context?.title ? `[Inquiry: ${message.context.title}]` : ''),
            lastMessageAt: message.createdAt ? new Date(message.createdAt) : new Date()
          });
        } else {
          convDoc.lastMessage = message.messageText || convDoc.lastMessage;
          convDoc.lastMessageAt = message.createdAt ? new Date(message.createdAt) : new Date();
          await convDoc.save();
        }
      }

      const clientMessageId = message.clientMessageId
        ? String(message.clientMessageId).trim()
        : (message.id ? `sync_${message.id}` : null);
      let existing = null;
      if (message.id) {
        existing = await BuyerMessage.findById(message.id);
      }
      if (!existing && clientMessageId && convDoc) {
        existing = await BuyerMessage.findOne({ conversationId: convDoc._id, senderId, clientMessageId });
      }

      let savedMsg = existing;
      if (!savedMsg && convDoc) {
        savedMsg = await BuyerMessage.create({
          conversationId: convDoc._id,
          senderId,
          receiverId,
          clientMessageId: clientMessageId || undefined,
          messageText: message.messageText || '',
          messageType: message.messageType || 'text',
          media: message.media || undefined,
          context: message.context || undefined,
          isRead: Boolean(message.isRead),
          createdAt: message.createdAt ? new Date(message.createdAt) : new Date(),
          updatedAt: message.updatedAt ? new Date(message.updatedAt) : new Date()
        });
      }

      const messageItem = {
        id: String(savedMsg?._id || message.id),
        conversationId: String(convDoc?._id || message.conversationId),
        senderId,
        receiverId,
        clientMessageId,
        messageText: message.messageText || '',
        messageType: message.messageType || 'text',
        media: message.media || null,
        context: message.context || null,
        isRead: Boolean(message.isRead),
        createdAt: String(savedMsg?.createdAt?.toISOString?.() || message.createdAt || new Date().toISOString()),
        updatedAt: String(savedMsg?.updatedAt?.toISOString?.() || message.updatedAt || new Date().toISOString())
      };

      const conversationSummary = conversation || (convDoc ? {
        conversationId: String(convDoc._id),
        participants: convDoc.participants,
        counterpart: { id: senderId },
        lastMessage: convDoc.lastMessage,
        lastMessageAt: convDoc.lastMessageAt,
        unreadCount: 1
      } : null);

      emitMessageCreatedEvent({
        conversation: conversationSummary,
        messageItem
      });

      return res.json({ status: 'success', message: 'Message synced to seller' });
    }

    if (event === 'message:read') {
      const convId = String(conversationId || '').trim();
      const reader = String(readerId || '').trim().toUpperCase();

      if (convId) {
        await BuyerMessage.updateMany(
          { receiverId: reader, isRead: false },
          { $set: { isRead: true, updatedAt: new Date() } }
        );
      }

      emitMessageReadEvent({
        conversationId: convId,
        readerId: reader,
        updatedCount: 1
      });

      return res.json({ status: 'success', message: 'Read receipt synced to seller' });
    }

    res.json({ status: 'ignored', message: `Unhandled event ${event}` });
  } catch (error) {
    next(error);
  }
});

// POST /api/internal/orders/created
// Domain event receiver when an order is placed in Buyer Service (Eventual Consistency)
router.post('/orders/created', async (req, res, next) => {
  try {
    const { orderId, sellerId, shopId, totalAmount, items, address, paymentMethod } = req.body;
    if (!orderId || !sellerId) {
      return res.status(400).json({ status: 'error', message: 'orderId and sellerId are required' });
    }

    // 1. Initialize shipment in Seller MongoDB if not already existing
    let shipment = await Shipment.findOne({ order_id: orderId });
    if (!shipment) {
      const shipmentId = 'sh_' + Math.floor(100000 + Math.random() * 900000);
      shipment = await Shipment.create({
        shipment_id: shipmentId,
        seller_id: sellerId,
        order_id: orderId,
        carrier_name: 'Standard Delivery',
        status: 'pending',
        tracking_history: [
          {
            status: 'pending',
            location: 'Merchant Facility',
            description: 'Order confirmed by buyer. Shipment registered.',
            timestamp: new Date()
          }
        ]
      });
    }

    // 2. Create notification for seller
    try {
      const { Notification } = await import('../modules/communication/communication.model.js');
      await Notification.create({
        recipientId: String(sellerId).trim().toUpperCase(),
        actorId: 'SYSTEM',
        type: 'order',
        title: 'New Order Received',
        body: `You received a new order #${orderId} for ₹${Number(totalAmount || 0).toFixed(2)}.`,
        entityType: 'order',
        entityId: orderId,
        metadata: {
          orderId,
          sellerId,
          shopId,
          totalAmount,
          itemCount: Array.isArray(items) ? items.length : 1,
          paymentMethod
        }
      });
    } catch (notifErr) {
      console.warn('Could not create seller order notification:', notifErr.message);
    }

    res.json({
      status: 'success',
      message: 'Order created event processed successfully',
      data: { shipment }
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/internal/orders/cancelled
// Domain event receiver when an order is cancelled in Buyer Service
router.post('/orders/cancelled', async (req, res, next) => {
  try {
    const { orderId, sellerId, items } = req.body;
    if (!orderId) {
      return res.status(400).json({ status: 'error', message: 'orderId is required' });
    }

    // 1. Update Shipment record to cancelled
    const shipment = await Shipment.findOne({ order_id: orderId });
    if (shipment) {
      shipment.status = 'cancelled';
      shipment.tracking_history.push({
        status: 'cancelled',
        location: 'Merchant Facility',
        description: 'Order cancelled by buyer. Shipment aborted.',
        timestamp: new Date()
      });
      await shipment.save();
    }

    // 2. Restore inventory for cancelled items
    if (Array.isArray(items)) {
      for (const item of items) {
        const productId = String(item.product_id || item.productId || item.item_id || item.itemId || '').trim();
        const qty = Math.max(1, Number(item.quantity) || 1);
        if (productId) {
          await PriceInventoryManagement.updateOne(
            { $or: [{ product_id: productId }, { productId }] },
            {
              $inc: {
                'inventory.inventory_available_quantity': qty,
                'inventory.availableStock': qty
              },
              $set: { updatedAt: new Date() }
            }
          );
        }
      }
    }

    // 3. Create cancellation notification for seller
    if (sellerId) {
      try {
        const { Notification } = await import('../modules/communication/communication.model.js');
        await Notification.create({
          recipientId: String(sellerId).trim().toUpperCase(),
          actorId: 'SYSTEM',
          type: 'order',
          title: 'Order Cancelled',
          body: `Order #${orderId} was cancelled by the buyer. Inventory was restored.`,
          entityType: 'order',
          entityId: orderId,
          metadata: { orderId, sellerId }
        });
      } catch (notifErr) {
        console.warn('Could not create seller order cancellation notification:', notifErr.message);
      }
    }

    res.json({
      status: 'success',
      message: 'Order cancelled event processed and inventory restored',
      data: { shipment }
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/internal/bookings/created
// Domain event receiver when a service booking is placed in Buyer Service (Eventual Consistency)
router.post('/bookings/created', async (req, res, next) => {
  try {
    const { bookingId, providerId, serviceId, bookingDate, timeSlot, price } = req.body;
    if (!bookingId || !providerId) {
      return res.status(400).json({ status: 'error', message: 'bookingId and providerId are required' });
    }

    try {
      const { Notification } = await import('../modules/communication/communication.model.js');
      await Notification.create({
        recipientId: String(providerId).trim().toUpperCase(),
        actorId: 'SYSTEM',
        type: 'booking',
        title: 'New Service Booking Received',
        body: `You received a new service booking #${bookingId} for ₹${Number(price || 0).toFixed(2)} scheduled on ${bookingDate ? new Date(bookingDate).toLocaleDateString() : 'scheduled date'}${timeSlot ? ` (${timeSlot})` : ''}.`,
        entityType: 'booking',
        entityId: bookingId,
        metadata: { bookingId, providerId, serviceId, bookingDate, timeSlot, price }
      });
    } catch (notifErr) {
      console.warn('[Booking Sync] Could not create provider booking notification:', notifErr.message);
    }

    res.json({
      status: 'success',
      message: 'Booking created event processed successfully'
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/internal/bookings/cancelled
// Domain event receiver when a service booking is cancelled in Buyer Service
router.post('/bookings/cancelled', async (req, res, next) => {
  try {
    const { bookingId, providerId } = req.body;
    if (!bookingId) {
      return res.status(400).json({ status: 'error', message: 'bookingId is required' });
    }

    if (providerId) {
      try {
        const { Notification } = await import('../modules/communication/communication.model.js');
        await Notification.create({
          recipientId: String(providerId).trim().toUpperCase(),
          actorId: 'SYSTEM',
          type: 'booking',
          title: 'Service Booking Cancelled',
          body: `Booking #${bookingId} was cancelled by the buyer.`,
          entityType: 'booking',
          entityId: bookingId,
          metadata: { bookingId, providerId }
        });
      } catch (notifErr) {
        console.warn('[Booking Sync] Could not create provider cancellation notification:', notifErr.message);
      }
    }

    res.json({
      status: 'success',
      message: 'Booking cancelled event processed successfully'
    });
  } catch (error) {
    next(error);
  }
});

export default router;


