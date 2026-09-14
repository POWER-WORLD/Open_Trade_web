import { ShippingSetting } from '../../models/mongo/shippingSetting.model.js';
import { DeliveryPartner } from '../../models/mongo/deliveryPartner.model.js';
import { Shipment } from '../../models/mongo/shipment.model.js';
import { ReturnRequest } from '../../models/mongo/returnRequest.model.js';
import { escapeRegex } from '../../shared/utils/regexHelper.js';
import { urlsConfig } from '../../config/urls.config.js';
import { authConfig } from '../../config/auth.config.js';

export class ShippingService {
  // ==========================================
  // SHIPPING SETTINGS
  // ==========================================
  async getSettings({ sellerId }) {
    let settings = await ShippingSetting.findOne({ seller_id: sellerId });
    if (!settings) {
      // Create default settings for the seller
      settings = await ShippingSetting.create({
        seller_id: sellerId,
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
      });
    }
    return { status: 'success', data: settings };
  }

  async updateSettings({ sellerId, payload }) {
    let settings = await ShippingSetting.findOneAndUpdate(
      { seller_id: sellerId },
      { $set: payload },
      { new: true, upsert: true }
    );
    return { status: 'success', data: settings, message: 'Settings updated successfully' };
  }

  // ==========================================
  // DELIVERY PARTNERS
  // ==========================================
  async getPartners({ sellerId }) {
    let partners = await DeliveryPartner.find({ seller_id: sellerId });
    
    // Seed default partners if none exist
    if (partners.length === 0) {
      const defaultPartners = [
        { partner_id: 'dp_dhl', seller_id: sellerId, name: 'DHL Express', status: 'active', api_key: 'dhl_mock_key_abc123', base_charge: 350, rate_per_kg: 50, is_custom: false },
        { partner_id: 'dp_fedex', seller_id: sellerId, name: 'FedEx B2B', status: 'active', api_key: 'fedex_mock_key_xyz987', base_charge: 300, rate_per_kg: 40, is_custom: false },
        { partner_id: 'dp_bluedart', seller_id: sellerId, name: 'BlueDart Ground', status: 'inactive', api_key: '', base_charge: 200, rate_per_kg: 30, is_custom: false },
        { partner_id: 'dp_delhivery', seller_id: sellerId, name: 'Delhivery Express', status: 'inactive', api_key: '', base_charge: 150, rate_per_kg: 25, is_custom: false },
        { partner_id: 'dp_custom', seller_id: sellerId, name: 'Local Self-Delivery', status: 'active', api_key: 'local_courier', base_charge: 80, rate_per_kg: 10, is_custom: true }
      ];
      partners = await DeliveryPartner.insertMany(defaultPartners);
    }
    return { status: 'success', data: partners };
  }

  async updatePartner({ sellerId, partnerId, payload }) {
    const partner = await DeliveryPartner.findOneAndUpdate(
      { seller_id: sellerId, partner_id: partnerId },
      { $set: payload },
      { new: true, upsert: true }
    );
    return { status: 'success', data: partner, message: `${partner.name} updated successfully` };
  }

  // ==========================================
  // SHIPMENTS (TRACKING)
  // ==========================================
  async getShipments({ sellerId, orderId, search, status }) {
    const query = { seller_id: sellerId };
    
    if (orderId) {
      query.order_id = orderId;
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

    let shipments = await Shipment.find(query).sort({ createdAt: -1 });

    // Seed mock shipments if none exist to let user interact with Tracking page immediately
    if (shipments.length === 0 && !orderId && !search && (!status || status === 'all')) {
      const mockShipments = [
        {
          shipment_id: 'sh_908123',
          seller_id: sellerId,
          order_id: 'ord_749302',
          carrier_id: 'dp_dhl',
          carrier_name: 'DHL Express',
          tracking_number: 'DHL-89730219-IN',
          status: 'in_transit',
          estimated_delivery: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
          tracking_history: [
            { status: 'pending', location: 'Mumbai Warehouse', description: 'Shipment info registered by seller', timestamp: new Date(Date.now() - 36 * 3600000) },
            { status: 'pickup_requested', location: 'Mumbai Warehouse', description: 'Courier pickup scheduled and package received', timestamp: new Date(Date.now() - 24 * 3600000) },
            { status: 'in_transit', location: 'DHL Hub Mumbai', description: 'Departed sorting facility', timestamp: new Date(Date.now() - 12 * 3600000) }
          ]
        },
        {
          shipment_id: 'sh_384029',
          seller_id: sellerId,
          order_id: 'ord_104829',
          carrier_id: 'dp_fedex',
          carrier_name: 'FedEx B2B',
          tracking_number: 'FDX-74029312-IN',
          status: 'delivered',
          estimated_delivery: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
          tracking_history: [
            { status: 'pending', location: 'Mumbai Warehouse', description: 'Shipment created', timestamp: new Date(Date.now() - 5 * 24 * 3600000) },
            { status: 'pickup_requested', location: 'Mumbai Warehouse', description: 'FedEx picked up shipment', timestamp: new Date(Date.now() - 4 * 24 * 3600000) },
            { status: 'in_transit', location: 'FedEx Hub Pune', description: 'Arrived at destination hub', timestamp: new Date(Date.now() - 3 * 24 * 3600000) },
            { status: 'out_for_delivery', location: 'Pune City Office', description: 'Out for delivery to buyer', timestamp: new Date(Date.now() - 2 * 24 * 3600000) },
            { status: 'delivered', location: 'Pune Sector 4', description: 'Delivered. Signed by Ramesh Kumar', timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000) }
          ]
        }
      ];
      await Shipment.insertMany(mockShipments);
      shipments = await Shipment.find(query).sort({ createdAt: -1 });
    }

    return { status: 'success', data: shipments };
  }

  async createShipment({ sellerId, payload }) {
    const shipmentId = 'sh_' + Math.floor(100000 + Math.random() * 900000);
    const trackingNumber = (payload.tracking_number || (payload.carrier_name.substring(0, 3).toUpperCase() + '-' + Math.floor(10000000 + Math.random() * 90000000) + '-IN')).trim();

    const shipment = await Shipment.create({
      shipment_id: shipmentId,
      seller_id: sellerId,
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

  async updateShipmentStatus({ sellerId, shipmentId, payload }) {
    const { status, location, description, tracking_number } = payload;
    
    const updateObj = {};
    if (status) updateObj.status = status;
    if (tracking_number) updateObj.tracking_number = tracking_number;

    const shipment = await Shipment.findOne({ seller_id: sellerId, shipment_id: shipmentId });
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
      location: location || 'Transit Node',
      description: description || `Shipment status updated to: ${status || shipment.status}`,
      timestamp: new Date()
    });

    await shipment.save();

    // Propagate status update asynchronously to Buyer Service (Eventual Consistency)
    if (shipment.order_id) {
      Promise.resolve().then(async () => {
        try {
          const buyerUrl = (urlsConfig.backend?.buyer || process.env.BUYER_BACKEND_URL || 'http://localhost:5002').replace(/\/+$/, '');
          const internalKey = (authConfig.internalServiceKeys?.seller || process.env.SELLER_INTERNAL_API_KEY || 'openedtrade-internal-service-key-2026').replace(/^["']|["']$/g, '').trim();

          await fetch(`${buyerUrl}/api/internal/orders/${encodeURIComponent(shipment.order_id)}/status`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              'x-internal-service-key': internalKey
            },
            body: JSON.stringify({
              deliveryStatus: status || shipment.status,
              status: (status === 'delivered' ? 'delivered' : undefined)
            }),
            signal: AbortSignal.timeout(5000)
          });
        } catch (syncErr) {
          console.warn(`[Shipment Sync] Failed to propagate shipment status to buyer backend for order ${shipment.order_id}:`, syncErr.message);
        }
      });
    }

    return { status: 'success', data: shipment, message: 'Shipment status updated' };
  }

  // ==========================================
  // RETURN MANAGEMENT
  // ==========================================
  async getReturns({ sellerId, orderId, status }) {
    const query = { seller_id: sellerId };
    if (orderId) {
      query.order_id = orderId;
    }
    if (status && status !== 'all') {
      query.status = status;
    }

    let returns = await ReturnRequest.find(query).sort({ createdAt: -1 });

    // Seed mock returns if none exist to enable immediate Return Management testing
    if (returns.length === 0 && !orderId && (!status || status === 'all')) {
      const mockReturns = [
        {
          return_id: 'ret_472891',
          seller_id: sellerId,
          order_id: 'ord_104829',
          customer_name: 'Anjali Sharma',
          items: [
            { product_id: 'p_8402', product_name: 'Wireless Ergonomic Keyboard', quantity: 2, price: 1200 }
          ],
          reason: 'Defective keys on the left side of the keyboard',
          status: 'requested',
          refund_amount: 2400,
          return_tracking_number: '',
          return_carrier: '',
          restocking_fee: 0,
          notes: 'Customer uploaded photo showing cosmetic keyboard damage.'
        },
        {
          return_id: 'ret_927182',
          seller_id: sellerId,
          order_id: 'ord_994029',
          customer_name: 'Karan Malhotra',
          items: [
            { product_id: 'p_2931', product_name: 'Industrial Safety Goggles (Pack of 5)', quantity: 1, price: 850 }
          ],
          reason: 'Ordered wrong item. Needed anti-fog variant.',
          status: 'refunded',
          refund_amount: 765, // 850 - 10% restocking fee (85)
          return_tracking_number: 'RET-DLV-392019-IN',
          return_carrier: 'Delhivery Express',
          restocking_fee: 10,
          notes: 'Return received in original sealed packing. Refund issued minus 10% restocking fee.'
        }
      ];
      await ReturnRequest.insertMany(mockReturns);
      returns = await ReturnRequest.find(query).sort({ createdAt: -1 });
    }

    return { status: 'success', data: returns };
  }

  async createReturnRequest({ sellerId, payload }) {
    const returnId = 'ret_' + Math.floor(100000 + Math.random() * 900000);
    const buyerUrl = (urlsConfig.backend?.buyer || process.env.BUYER_BACKEND_URL || 'http://localhost:5002').replace(/\/+$/, '');
    const internalKey = (authConfig.internalServiceKeys?.seller || process.env.SELLER_INTERNAL_API_KEY || 'openedtrade-internal-service-key-2026').replace(/^["']|["']$/g, '').trim();

    let verifiedCustomerName = payload.customer_name || 'Anonymous Customer';
    let verifiedItems = payload.items || [];
    let calculatedRefund = Number(payload.refund_amount) || 0;
    const restockingFee = Math.max(0, Number(payload.restocking_fee) || 0);

    // Cross-validate against authoritative Buyer Neon Order & OrderItems Snapshot
    try {
      const orderResp = await fetch(`${buyerUrl}/api/internal/orders/${encodeURIComponent(payload.order_id)}`, {
        headers: { 'x-internal-service-key': internalKey },
        signal: AbortSignal.timeout(5000),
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
            // Map and authoritatively verify returned items against immutable purchase records
            const incomingItems = Array.isArray(payload.items) && payload.items.length > 0
              ? payload.items
              : orderItems;

            verifiedItems = incomingItems.map((reqItem) => {
              const reqProductId = String(reqItem.product_id || reqItem.productId || reqItem.item_id || '').trim();
              const matchedOrderItem = orderItems.find((oi) =>
                String(oi.productId || oi.product_id || '').trim() === reqProductId ||
                String(oi.orderItemId || oi.order_item_id || '').trim() === reqProductId
              );

              const authorizedPrice = matchedOrderItem ? Number(matchedOrderItem.price) : (Number(reqItem.price) || 0);
              const authorizedTitle = matchedOrderItem ? (matchedOrderItem.title || 'Product') : (reqItem.product_name || 'Product');
              const returnQty = Math.max(1, Number(reqItem.quantity) || 1);

              return {
                product_id: matchedOrderItem ? matchedOrderItem.productId : reqProductId,
                product_name: authorizedTitle,
                quantity: returnQty,
                price: authorizedPrice,
              };
            });

            // Recalculate maximum allowable refund from frozen invoice prices
            const maxEligible = verifiedItems.reduce((sum, it) => sum + (it.price * it.quantity), 0);
            calculatedRefund = Math.max(0, Number((maxEligible - restockingFee).toFixed(2)));
          }
        }
      }
    } catch (orderFetchErr) {
      console.warn(`[Return Request] Warning: Could not cross-verify order #${payload.order_id} with buyer backend (${orderFetchErr.message}). Using defensive payload fallback.`);
    }

    const returnReq = await ReturnRequest.create({
      return_id: returnId,
      seller_id: sellerId,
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

  async updateReturnStatus({ sellerId, returnId, payload }) {
    const { status, notes, refund_amount, return_tracking_number, return_carrier, restocking_fee } = payload;
    
    const returnReq = await ReturnRequest.findOne({ seller_id: sellerId, return_id: returnId });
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

    // Propagate return refund to Buyer Service and restore inventory (Eventual Consistency)
    if (status === 'refunded' && returnReq.order_id) {
      Promise.resolve().then(async () => {
        try {
          const buyerUrl = (urlsConfig.backend?.buyer || process.env.BUYER_BACKEND_URL || 'http://localhost:5002').replace(/\/+$/, '');
          const internalKey = (authConfig.internalServiceKeys?.seller || process.env.SELLER_INTERNAL_API_KEY || 'openedtrade-internal-service-key-2026').replace(/^["']|["']$/g, '').trim();

          await fetch(`${buyerUrl}/api/internal/orders/${encodeURIComponent(returnReq.order_id)}/status`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              'x-internal-service-key': internalKey
            },
            body: JSON.stringify({
              status: 'returned',
              paymentStatus: 'refunded'
            }),
            signal: AbortSignal.timeout(5000)
          });

          // Restore inventory for returned items
          if (Array.isArray(returnReq.items)) {
            const { PriceInventoryManagement } = await import('../priceInventoryManagement/priceInventoryManagement.model.js');
            for (const item of returnReq.items) {
              const productId = String(item.product_id || item.productId || item.item_id || item.id || '').trim();
              const qty = Math.max(1, Number(item.quantity) || 1);
              if (productId) {
                await PriceInventoryManagement.updateOne(
                  { productId },
                  {
                    $inc: { 'inventory.availableStock': qty },
                    $set: { updatedAt: new Date() }
                  }
                );
              }
            }
          }
        } catch (syncErr) {
          console.warn(`[Return Sync] Failed to propagate return status for order ${returnReq.order_id}:`, syncErr.message);
        }
      });
    }

    return { status: 'success', data: returnReq, message: `Return request status updated to ${status || returnReq.status}` };
  }
}
