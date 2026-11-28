import { urlsConfig } from '../../config/urls.config.js';
import { authConfig } from '../../config/auth.config.js';
import { pgPool } from '../../config/postgres.js';
import { Product } from '../../modules/product/product.model.js';
import { PriceInventoryManagement } from '../../modules/priceInventoryManagement/priceInventoryManagement.model.js';
import { SellerShop } from '../../modules/account/entities/SellerShopEntity.js';
import { Service } from '../../modules/services/services.model.js';
import { PricePoliciesManagement } from '../../modules/pricePoliciesManagement/pricePoliciesManagement.model.js';
import { fetchWithTimeout } from '../../utils/httpClient.js';

const VERCEL_REQUEST_CONTEXT_SYMBOL = Symbol.for('@vercel/request-context');

/**
 * Attaches an async background promise to Vercel's waitUntil() when running
 * in serverless functions so the runtime does not freeze mid-flight.
 *
 * @param {Promise<unknown>} promise
 */
function scheduleBackgroundTask(promise) {
  try {
    const ctx = globalThis[VERCEL_REQUEST_CONTEXT_SYMBOL]?.get?.();
    if (ctx && typeof ctx.waitUntil === 'function') {
      ctx.waitUntil(promise);
    }
  } catch {
    // Ignore outside Vercel runtime
  }
  return promise;
}

/**
 * Dispatches a marketplace sync event asynchronously to the buyer backend (server2).
 * Fetches the required raw documents from the seller database and sends them in the payload.
 *
 * @param {string} event_type - The type of sync event (e.g. ProductCreated, ProductUpdated)
 * @param {string} entity_id - The ID of the modified entity
 */
export function dispatchSyncEvent(event_type, entity_id) {
  const base = urlsConfig.backend?.buyer || '';
  if (!base) {
    console.warn(`[Sync Dispatch] Skipping dispatch for event ${event_type} because buyer backend URL is not configured.`);
    return Promise.resolve();
  }
  const apiBase = base.replace(/\/internal\/?$/, '');
  const url = `${apiBase.replace(/\/+$/, '')}/api/marketplace/sync/event`;

  const syncTask = (async () => {
    try {
      let payload = null;

      if (event_type === 'ProductCreated' || event_type === 'ProductUpdated') {
        const productDoc = await Product.findOne({ product_id: entity_id }).lean().exec();
        if (productDoc) {
          const [inventoryDoc, shopDoc] = await Promise.all([
            PriceInventoryManagement.findOne({ product_id: entity_id }).lean().exec(),
            SellerShop.findOne({ shop_id: productDoc.shop_id }).lean().exec()
          ]);
          payload = { productDoc, inventoryDoc, shopDoc };
        }
      } else if (event_type === 'ServiceCreated' || event_type === 'ServiceUpdated') {
        const serviceDoc = await Service.findOne({ service_id: entity_id }).lean().exec();
        if (serviceDoc) {
          const providerId = serviceDoc.shop_id || serviceDoc.provider_id;
          const [policyDoc, providerDoc] = await Promise.all([
            PricePoliciesManagement.findOne({ service_id: entity_id }).lean().exec(),
            providerId
              ? SellerShop.findOne({ $or: [{ shop_id: providerId }, { seller_id: providerId }] }).lean().exec()
              : Promise.resolve(null)
          ]);
          payload = { serviceDoc, policyDoc, providerDoc };
        }
      } else if (event_type === 'ShopUpdated' || event_type === 'ProviderUpdated') {
        const shopDoc = await SellerShop.findOne({ shop_id: entity_id }).lean().exec();
        if (shopDoc) {
          const userResult = await pgPool.query(
            `SELECT user_id, seller_id, seller_full_name, full_name, seller_email, email,
                    seller_phone_number, phone, COALESCE(seller_account_status, 'active') AS status,
                    seller_account_status, email_verified, phone_verified, seller_profile_image,
                    profile_photo_url, short_bio, created_at, seller_created_at
             FROM seller_users WHERE seller_id = $1 LIMIT 1`,
            [shopDoc.seller_id]
          );
          const sellerUser = userResult.rows[0] || null;
          payload = { shopDoc, sellerUser };
        }
      }

      const rawKey =
        authConfig.internalServiceKeys?.seller ||
        process.env.SELLER_INTERNAL_API_KEY ||
        process.env.INTERNAL_SERVICE_KEY ||
        'openedtrade-internal-service-key-2026';
      const internalKey = String(rawKey || '').replace(/^["']|["']$/g, '').trim();

      const res = await fetchWithTimeout(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-internal-service-key': internalKey
        },
        body: JSON.stringify({ event_type, entity_id, payload }),
        timeoutMs: 5000
      });

      if (!res.ok) {
        const text = await res.text().catch(() => '');
        console.warn(`[Sync Dispatch] Warning: Sync event ${event_type} for ${entity_id} failed (${res.status}): ${text}`);
      }
    } catch (err) {
      console.error(`[Sync Dispatch] Error dispatching ${event_type} for ${entity_id}:`, err?.message || err);
    }
  })();

  return scheduleBackgroundTask(syncTask);
}
