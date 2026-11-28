import { ShippingSetting } from '../../models/mongo/shippingSetting.model.js';
import { DeliveryPartner } from '../../models/mongo/deliveryPartner.model.js';
import { Shipment } from '../../models/mongo/shipment.model.js';
import { ReturnRequest } from '../../models/mongo/returnRequest.model.js';
import { escapeRegex } from '../../shared/utils/regexHelper.js';
import { urlsConfig } from '../../config/urls.config.js';
import { authConfig } from '../../config/auth.config.js';
import { fetchWithTimeout } from '../../utils/httpClient.js';
import { buildPaginationMeta, parsePaginationParams } from '../../utils/apiHelpers.js';
import { delByPrefix, delCached, withCache } from '../../utils/cacheService.js';

export class ShippingService {
  // ==========================================
  // SHIPPING SETTINGS
  // ==========================================
  async getSettings({ seller_id }) {
    return withCache(`seller1:v1:shipping:settings:${seller_id}`, 300, async () => {
      let settings = await ShippingSetting.findOne({ seller_id }).lean();
      if (!settings) {
        const created = await ShippingSetting.findOneAndUpdate(
          { seller_id },
          {
            $setOnInsert: {
              seller_id,
              free_shipping_threshold: 1500,
              flat_rate: 150,
              handling_fee: 50,
              origin_address: {
                street: '102, Business Hub, Phase 2',
                city: 'Mumbai',
                state: 'Maharashtra',
                country: 'India',
                zip: '400001'
              },
              shipping_zones: [
                { name: 'Zone A - Metro', rate: 100, estimated_days: '1-3 days', countries: ['India'] },
                { name: 'Zone B - National', rate: 200, estimated_days: '3-6 days', countries: ['India'] }
              ],
              package_sizes: [
                { name: 'Small Box', length: 15, width: 10, height: 5, max_weight: 2 },
                { name: 'Medium Box', length: 30, width: 20, height: 15, max_weight: 10 },
                { name: 'Large Box', length: 50, width: 40, height: 30, max_weight: 30 }
              ]
            }
          },
          { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
        ).lean();
        settings = created;
      }
      return { status: 'success', data: settings };
    });
  }

  async updateSettings({ seller_id, payload }) {
    const settings = await ShippingSetting.findOneAndUpdate(
      { seller_id },
      { $set: payload },
      { returnDocument: 'after', upsert: true }
    ).lean();
    await delCached(`seller1:v1:shipping:settings:${seller_id}`);
    return { status: 'success', data: settings, message: 'Settings updated successfully' };
  }

  // ==========================================
  // DELIVERY PARTNERS
  // ==========================================
  async getPartners({ seller_id }) {
    return withCache(`seller1:v1:shipping:partners:${seller_id}`, 300, async () => {
      let partners = await DeliveryPartner.find({ seller_id }).lean();

      if (partners.length === 0) {
        const defaultPartners = [
          { partner_id: 'dp_dhl', seller_id, name: 'DHL Express', status: 'active', api_key: '', base_charge: 350, rate_per_kg: 50, is_custom: false },
          { partner_id: 'dp_fedex', seller_id, name: 'FedEx B2B', status: 'active', api_key: '', base_charge: 300, rate_per_kg: 40, is_custom: false },
          { partner_id: 'dp_bluedart', seller_id, name: 'BlueDart Ground', status: 'inactive', api_key: '', base_charge: 200, rate_per_kg: 30, is_custom: false },
          { partner_id: 'dp_delhivery', seller_id, name: 'Delhivery Express', status: 'inactive', api_key: '', base_charge: 150, rate_per_kg: 25, is_custom: false },
          { partner_id: 'dp_custom', seller_id, name: 'Local Self-Delivery', status: 'active', api_key: '', base_charge: 80, rate_per_kg: 10, is_custom: true }
        ];
        const inserted = await DeliveryPartner.insertMany(defaultPartners, { ordered: false }).catch(() => []);
        partners = inserted.length > 0 ? inserted.map((doc) => (doc.toObject ? doc.toObject() : doc)) : await DeliveryPartner.find({ seller_id }).lean();
      }
      return { status: 'success', data: partners };
    });
  }

  async updatePartner({ seller_id, partner_id, payload }) {
    const partner = await DeliveryPartner.findOneAndUpdate(
      { seller_id, partner_id },
      { $set: payload },
      { returnDocument: 'after', upsert: true }
    ).lean();
    await delCached(`seller1:v1:shipping:partners:${seller_id}`);
    return { status: 'success', data: partner, message: `${partner.name} updated successfully` };
  }

  // ==========================================
  // SHIPMENTS (TRACKING)
  // ==========================================
  async getShipments({ seller_id, order_id, search, status, page, limit }) {
    const query = { seller_id };

    if (order_id) {
      query.order_id = order_id;
    }
    if (status && status !== 'all') {
      query.status = status;
    }
    if (search) {
      const escaped = escapeRegex(search);
      query.$or = [
        { tracking_number: { $regex: escaped, $options: 'i' } },
        { order_id: { $regex: escaped, $options: 'i' } },
        { shipment_id: { $regex: escaped, $options: 'i' } }
      ];
    }

    const pagination = parsePaginationParams({ page, limit }, { defaultLimit: 20, maxLimit: 100 });
    let dbQuery = Shipment.find(query).sort({ createdAt: -1 });
    if (pagination.enabled) {
      dbQuery = dbQuery.skip(pagination.skip).limit(pagination.limit);
    }

    const [shipments, total] = await Promise.all([
      dbQuery.lean(),
      pagination.enabled ? Shipment.countDocuments(query) : Promise.resolve(null)
    ]);

    if (pagination.enabled) {
      return {
        status: 'success',
        data: shipments,
        pagination: buildPaginationMeta({ page: pagination.page, limit: pagination.limit, total })
      };
    }

    return { status: 'success', data: shipments };
  }

  async createShipment({ seller_id, payload }) {
    const shipment_id = 'sh_' + Math.floor(100000 + Math.random() * 900000);
    const trackingNumber = (payload.tracking_number || (payload.carrier_name.substring(0, 3).toUpperCase() + '-' + Math.floor(10000000 + Math.random() * 90000000) + '-IN')).trim();

    const shipment = await Shipment.create({
      shipment_id,
      seller_id,
      order_id: payload.order_id,
      carrier_id: payload.carrier_id,
      carrier_name: payload.carrier_name,
      tracking_number: trackingNumber,
      status: payload.status || 'pending',
      estimated_delivery: payload.estimated_delivery ? new Date(payload.estimated_delivery) : new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      tracking_history: [
        {
          status: payload.status || 'pending',
          location: payload.location || 'Mumbai Warehouse',
          description: payload.description || 'Shipment initialized and carrier assigned.',
          timestamp: new Date()
        }
      ]
    });

    return { status: 'success', data: shipment, message: 'Shipment created successfully' };
  }

  async updateShipmentStatus({ seller_id, shipment_id, payload }) {
    const { status, location, description, tracking_number } = payload;

    const shipment = await Shipment.findOne({ seller_id, shipment_id });
    if (!shipment) {
      throw new Error('Shipment not found');
    }

    if (status) {
      shipment.status = status;
    }
    if (tracking_number) {
      shipment.tracking_number = tracking_number;
    }

    shipment.tracking_history.push({
      status: status || shipment.status,
      location: location || 'Transit Hub',
      description: description || `Status updated to ${status || shipment.status}`,
      timestamp: new Date()
    });

    await shipment.save();

    if (['in_transit', 'out_for_delivery', 'delivered'].includes(status)) {
      const syncPromise = (async () => {
        try {
          const buyerUrl = (urlsConfig.backend?.buyer || process.env.BUYER_BACKEND_URL || 'http://localhost:5002').replace(/\/+$/, '');
          const internalKey = (authConfig.internalServiceKeys?.seller || process.env.SELLER_INTERNAL_API_KEY || 'openedtrade-internal-service-key-2026').replace(/^["']|["']$/g, '').trim();

          const mappedOrderStatus = status === 'delivered' ? 'delivered' : 'shipped';
          const mappedShippingStatus = status;

          await fetchWithTimeout(`${buyerUrl}/api/internal/orders/${encodeURIComponent(shipment.order_id)}/status`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              'x-internal-service-key': internalKey
            },
            body: JSON.stringify({
              order_status: mappedOrderStatus,
              order_shipping_status: mappedShippingStatus
            }),
            timeoutMs: 5000
          });
        } catch (syncErr) {
          console.warn(`[Shipment Sync] Failed to propagate shipment status to buyer backend for order ${shipment.order_id}:`, syncErr.message);
        }
      })();
      const ctx = globalThis[Symbol.for('@vercel/request-context')]?.get?.();
      if (ctx && typeof ctx.waitUntil === 'function') {
        ctx.waitUntil(syncPromise);
      }
    }

    return { status: 'success', data: shipment, message: 'Shipment status updated' };
  }

  // ==========================================
  // RETURN MANAGEMENT
  // ==========================================
  async getReturns({ seller_id, order_id, status, page, limit }) {
    const query = { seller_id };
    if (order_id) {
      query.order_id = order_id;
    }
    if (status && status !== 'all') {
      query.status = status;
    }

    const pagination = parsePaginationParams({ page, limit }, { defaultLimit: 20, maxLimit: 100 });
    let dbQuery = ReturnRequest.find(query).sort({ createdAt: -1 });
    if (pagination.enabled) {
      dbQuery = dbQuery.skip(pagination.skip).limit(pagination.limit);
    }

    const [returns, total] = await Promise.all([
      dbQuery.lean(),
      pagination.enabled ? ReturnRequest.countDocuments(query) : Promise.resolve(null)
    ]);

    if (pagination.enabled) {
      return {
        status: 'success',
        data: returns,
        pagination: buildPaginationMeta({ page: pagination.page, limit: pagination.limit, total })
      };
    }

    return { status: 'success', data: returns };
  }

  async createReturnRequest({ seller_id, payload }) {
    const return_id = 'ret_' + Math.floor(100000 + Math.random() * 900000);
    const buyerUrl = (urlsConfig.backend?.buyer || process.env.BUYER_BACKEND_URL || 'http://localhost:5002').replace(/\/+$/, '');
    const internalKey = (authConfig.internalServiceKeys?.seller || process.env.SELLER_INTERNAL_API_KEY || 'openedtrade-internal-service-key-2026').replace(/^["']|["']$/g, '').trim();

    let verifiedCustomerName = payload.customer_name || 'Anonymous Customer';
    let verifiedItems = payload.items || [];
    let calculatedRefund = Number(payload.refund_amount) || 0;
    const restockingFee = Math.max(0, Number(payload.restocking_fee) || 0);

    try {
      const orderResp = await fetchWithTimeout(`${buyerUrl}/api/internal/orders/${encodeURIComponent(payload.order_id)}`, {
        method: 'GET',
        headers: { 'x-internal-service-key': internalKey },
        timeoutMs: 5000,
        retries: 1
      });

      if (orderResp.ok) {
        const orderData = await orderResp.json();
        const order = orderData?.data?.order || orderData?.order || orderData?.data;

        if (order) {
          if (order.address && typeof order.address === 'object' && order.address.full_name) {
            verifiedCustomerName = order.address.full_name;
          }

          const orderItems = Array.isArray(order.items) ? order.items : [];
          if (orderItems.length > 0) {
            const incomingItems = Array.isArray(payload.items) && payload.items.length > 0
              ? payload.items
              : orderItems;

            verifiedItems = incomingItems.map((reqItem) => {
              const reqProductId = String(reqItem.product_id || '').trim();
              const matchedOrderItem = orderItems.find((oi) =>
                String(oi.product_id || '').trim() === reqProductId ||
                String(oi.order_item_id || '').trim() === reqProductId
              );

              const authorizedPrice = matchedOrderItem ? Number(matchedOrderItem.order_item_price || matchedOrderItem.price) : (Number(reqItem.price) || 0);
              const authorizedTitle = matchedOrderItem ? (matchedOrderItem.order_item_name || matchedOrderItem.title || 'Product') : (reqItem.product_name || 'Product');
              const returnQty = Math.max(1, Number(reqItem.quantity) || 1);

              return {
                product_id: matchedOrderItem ? matchedOrderItem.product_id : reqProductId,
                product_name: authorizedTitle,
                quantity: returnQty,
                price: authorizedPrice
              };
            });

            const maxEligible = verifiedItems.reduce((sum, it) => sum + (it.price * it.quantity), 0);
            calculatedRefund = Math.max(0, Number((maxEligible - restockingFee).toFixed(2)));
          }
        }
      }
    } catch (orderFetchErr) {
      console.warn(`[Return Request] Warning: Could not cross-verify order #${payload.order_id} with buyer backend (${orderFetchErr.message}). Using defensive payload fallback.`);
    }

    const returnReq = await ReturnRequest.create({
      return_id,
      seller_id,
      order_id: payload.order_id,
      customer_name: verifiedCustomerName,
      items: verifiedItems,
      reason: payload.reason || 'Not satisfied with item quality',
      status: 'requested',
      refund_amount: calculatedRefund,
      return_tracking_number: '',
      return_carrier: '',
      restocking_fee: restockingFee,
      notes: payload.notes || ''
    });

    return { status: 'success', data: returnReq, message: 'Return request generated successfully' };
  }

  async updateReturnStatus({ seller_id, return_id, payload }) {
    const { status, notes, refund_amount, return_tracking_number, return_carrier, restocking_fee } = payload;

    const returnReq = await ReturnRequest.findOne({ seller_id, return_id });
    if (!returnReq) {
      throw new Error('Return request not found');
    }

    if (status) returnReq.status = status;
    if (notes !== undefined) returnReq.notes = notes;
    if (refund_amount !== undefined) returnReq.refund_amount = refund_amount;
    if (return_tracking_number !== undefined) returnReq.return_tracking_number = return_tracking_number;
    if (return_carrier !== undefined) returnReq.return_carrier = return_carrier;
    if (restocking_fee !== undefined) returnReq.restocking_fee = restocking_fee;

    await returnReq.save();

    if (status === 'refunded' && returnReq.order_id) {
      const syncPromise = (async () => {
        try {
          const buyerUrl = (urlsConfig.backend?.buyer || process.env.BUYER_BACKEND_URL || 'http://localhost:5002').replace(/\/+$/, '');
          const internalKey = (authConfig.internalServiceKeys?.seller || process.env.SELLER_INTERNAL_API_KEY || 'openedtrade-internal-service-key-2026').replace(/^["']|["']$/g, '').trim();

          const { PriceInventoryManagement } = await import('../priceInventoryManagement/priceInventoryManagement.model.js');
          const bulkOps = Array.isArray(returnReq.items)
            ? returnReq.items
                .map((item) => {
                  const product_id = String(item.product_id || '').trim();
                  const qty = Math.max(1, Number(item.quantity) || 1);
                  if (!product_id) return null;
                  return {
                    updateOne: {
                      filter: { product_id },
                      update: {
                        $inc: { 'inventory.inventory_available_quantity': qty },
                        $set: { updatedAt: new Date() }
                      }
                    }
                  };
                })
                .filter(Boolean)
            : [];

          await Promise.all([
            fetchWithTimeout(`${buyerUrl}/api/internal/orders/${encodeURIComponent(returnReq.order_id)}/status`, {
              method: 'PATCH',
              headers: {
                'Content-Type': 'application/json',
                'x-internal-service-key': internalKey
              },
              body: JSON.stringify({
                order_status: 'returned',
                order_payment_status: 'refunded'
              }),
              timeoutMs: 5000
            }),
            bulkOps.length > 0 ? PriceInventoryManagement.bulkWrite(bulkOps) : Promise.resolve(),
            delByPrefix('seller1:v1:products:shop:'),
            delByPrefix('seller1:v1:price-inv:shop:')
          ]);
        } catch (syncErr) {
          console.warn(`[Return Sync] Failed to propagate return status for order ${returnReq.order_id}:`, syncErr.message);
        }
      })();
      const ctx = globalThis[Symbol.for('@vercel/request-context')]?.get?.();
      if (ctx && typeof ctx.waitUntil === 'function') {
        ctx.waitUntil(syncPromise);
      }
    }

    return { status: 'success', data: returnReq, message: `Return request status updated to ${status || returnReq.status}` };
  }
}
