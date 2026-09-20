import { urlsConfig } from '../../config/urls.config.js';
import { authConfig } from '../../config/auth.config.js';
import { pgPool } from '../../config/postgres.js';
import { Product } from '../../modules/product/product.model.js';
import { PriceInventoryManagement } from '../../modules/priceInventoryManagement/priceInventoryManagement.model.js';
import { SellerShop } from '../../modules/account/entities/SellerShopEntity.js';
import { Service } from '../../modules/services/services.model.js';
import { PricePoliciesManagement } from '../../modules/pricePoliciesManagement/pricePoliciesManagement.model.js';

/**
 * Dispatches a marketplace sync event asynchronously to the buyer backend (server2).
 * Fetches the required raw documents from the seller database and sends them in the payload.
 * 
 * @param {string} eventType - The type of sync event (e.g. ProductCreated, ProductUpdated)
 * @param {string} entityId - The ID of the modified entity
 */
export function dispatchSyncEvent(eventType, entityId) {
  const base = urlsConfig.backend?.buyer || '';
  if (!base) {
    console.warn(`[Sync Dispatch] Skipping dispatch for event ${eventType} because buyer backend URL is not configured.`);
    return;
  }
  const apiBase = base.replace(/\/internal\/?$/, '');
  const url = `${apiBase.replace(/\/+$/, '')}/api/marketplace/sync/event`;

  // Start the sync request asynchronously in a fire-and-forget manner
  Promise.resolve().then(async () => {
    try {
      let payload = null;

      if (eventType === 'ProductCreated' || eventType === 'ProductUpdated') {
        const productDoc = await Product.findOne({ product_id: entityId }).lean().exec();
        if (productDoc) {
          const inventoryDoc = await PriceInventoryManagement.findOne({
            $or: [{ product_id: entityId }, { productId: entityId }]
          }).lean().exec();
          const shopDoc = await SellerShop.findOne({
            $or: [{ shop_id: productDoc.shop_id || productDoc.shopId }, { shopId: productDoc.shop_id || productDoc.shopId }]
          }).lean().exec();
          payload = { productDoc, inventoryDoc, shopDoc };
        }
      } else if (eventType === 'ServiceCreated' || eventType === 'ServiceUpdated') {
        const serviceDoc = await Service.findOne({ service_id: entityId }).lean().exec();
        if (serviceDoc) {
          const policyDoc = await PricePoliciesManagement.findOne({ serviceId: entityId }).lean().exec();
          const providerDoc = await SellerShop.findOne({
            $or: [{ shop_id: serviceDoc.shopId || serviceDoc.shop_id }, { shopId: serviceDoc.shopId || serviceDoc.shop_id }]
          }).lean().exec();
          payload = { serviceDoc, policyDoc, providerDoc };
        }
      } else if (eventType === 'ShopUpdated' || eventType === 'ProviderUpdated') {
        const shopDoc = await SellerShop.findOne({
          $or: [{ shop_id: entityId }, { shopId: entityId }, { slug: entityId }]
        }).lean().exec();
        if (shopDoc) {
          const userResult = await pgPool.query(
            'SELECT user_id, seller_id, seller_full_name, full_name, seller_email, email, seller_phone_number, phone, status, email_verified, phone_verified, seller_profile_image, profile_photo_url, short_bio, created_at, seller_created_at FROM seller_users WHERE seller_id = $1 OR user_id = $1 LIMIT 1',
            [shopDoc.seller_id || shopDoc.sellerId]
          );
          const sellerUser = userResult.rows[0] || null;
          payload = { shopDoc, sellerUser };
        }
      }

      const rawKey = authConfig.internalServiceKeys?.seller || process.env.SELLER_INTERNAL_API_KEY || process.env.INTERNAL_SERVICE_KEY || 'openedtrade-internal-service-key-2026';
      const internalKey = String(rawKey || '').replace(/^["']|["']$/g, '').trim();

      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-internal-service-key': internalKey
        },
        body: JSON.stringify({ eventType, entityId, payload }),
      });

      if (!res.ok) {
        const text = await res.text().catch(() => '');
        console.warn(`[Sync Dispatch] Warning: Sync event ${eventType} for ${entityId} failed (${res.status}): ${text}`);
      } else {
        console.info(`[Sync Dispatch] Successfully dispatched ${eventType} for ${entityId}`);
      }
    } catch (err) {
      console.error(`[Sync Dispatch] Error dispatching ${eventType} for ${entityId}:`, err);
    }
  });
}

