import { Router } from 'express';
import { adminAuth } from '../middleware/auth';
import prisma from '../database/prisma';
import { getSellerDb, getWorkforceDb } from '../database/mongodb';
import { sellerApiClient, buyerApiClient, workforceApiClient } from '../services/serviceClients';

const router = Router();

const SELLER_TYPE_DISPLAY_LABELS: Record<'goods' | 'services' | 'hybrid_seller', string> = {
  goods: 'Goods seller',
  services: 'Services seller',
  hybrid_seller: 'Hybrid seller',
};

function normalizeSellerSpaceType(value: unknown): 'goods' | 'services' | 'hybrid_seller' {
  if (!value) return 'goods';
  const str = String(value).trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (['goods', 'good', 'goods_seller', 'product', 'products', 'retail'].includes(str)) return 'goods';
  if (['services', 'service', 'service_seller', 'services_seller', 'service_provider'].includes(str)) return 'services';
  if (['hybrid', 'hybrid_seller'].includes(str) || str.includes('hybrid')) return 'hybrid_seller';
  if (str.includes('service')) return 'services';
  return 'goods';
}

function normalizeList(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.map((item) => String(item || '').trim()).filter(Boolean);
}

function getSellerTypeLabel(spaceType?: string | null) {
  const normalized = normalizeSellerSpaceType(spaceType);
  return SELLER_TYPE_DISPLAY_LABELS[normalized];
}

function mapBuyerUser(user: any) {
  const buyer_id = String(user.buyer_id || user.buyerId || user.user_id || user.userId || '');
  const user_id = String(user.user_id || user.userId || buyer_id);
  const buyer_full_name = String(user.buyer_full_name || user.full_name || user.fullName || user.name || 'Buyer');
  const buyer_email = String(user.buyer_email || user.email || '');
  const buyer_phone_number = String(user.buyer_phone_number || user.phone || '');
  const buyer_email_verified = Boolean(user.buyer_email_verified ?? user.email_verified ?? user.emailVerified);
  const buyer_phone_verified = Boolean(user.buyer_phone_verified ?? user.phone_verified ?? user.phoneVerified);
  const buyer_account_status = String(user.buyer_account_status || user.account_status || user.status || 'active');
  const buyer_created_at = user.buyer_created_at || user.created_at || user.createdAt || null;
  const buyer_updated_at = user.buyer_updated_at || user.updated_at || user.updatedAt || null;

  return {
    record_type: 'buyer',
    account_type: 'buyer',
    recordType: 'buyer',
    accountType: 'buyer',
    role: 'buyer',
    id: buyer_id,
    buyer_id,
    buyerId: buyer_id,
    user_id,
    userId: user_id,
    name: buyer_full_name,
    full_name: buyer_full_name,
    fullName: buyer_full_name,
    buyer_full_name,
    status: buyer_account_status,
    account_status: buyer_account_status,
    buyer_email,
    email: buyer_email,
    buyer_phone_number,
    phone: buyer_phone_number,
    buyer_email_verified,
    email_verified: buyer_email_verified,
    emailVerified: buyer_email_verified,
    buyer_phone_verified,
    phone_verified: buyer_phone_verified,
    phoneVerified: buyer_phone_verified,
    buyer_account_status,
    buyer_created_at,
    created_at: buyer_created_at,
    createdAt: buyer_created_at,
    buyer_updated_at,
    updated_at: buyer_updated_at,
    updatedAt: buyer_updated_at,
  };
}

function mapSellerUser(user: any, shop: any) {
  const seller_id = String(
    user.seller_id || user.sellerId || user.user_id || user.userId || shop?.seller_id || shop?.sellerId || ''
  );
  const user_id = String(user.user_id || user.userId || seller_id);
  const seller_full_name = String(
    user.seller_full_name || user.full_name || user.fullName || user.name || shop?.seller_full_name || 'Seller'
  );
  const seller_email = String(user.seller_email || user.email || shop?.seller_email || '');
  const seller_phone_number = String(user.seller_phone_number || user.phone || shop?.seller_phone || '');
  const shop_id = String(shop?.shop_id || shop?.shopId || '');
  const shop_name = String(shop?.shop_name || shop?.shopName || shop?.space_name || shop?.spaceName || 'Shop');
  const shop_status = String(shop?.shop_status || shop?.status || 'active');
  const categories = normalizeList(shop?.categories || shop?.shop_categories);
  const subcategories = normalizeList(shop?.subcategories || shop?.shop_subcategories);

  const rawType = String(shop?.shop_type || shop?.space_type || shop?.spaceType || user.shop_type || 'goods');
  const shop_type = normalizeSellerSpaceType(rawType);
  const seller_type_label = SELLER_TYPE_DISPLAY_LABELS[shop_type] || 'Goods Seller';

  const seller_created_at =
    user.seller_created_at || user.created_at || shop?.shop_created_at || shop?.createdAt || null;
  const seller_updated_at =
    user.seller_updated_at || user.updated_at || shop?.shop_updated_at || shop?.updatedAt || null;
  const seller_email_verified = Boolean(user.seller_email_verified ?? user.email_verified ?? user.emailVerified);
  const seller_phone_verified = Boolean(user.seller_phone_verified ?? user.phone_verified ?? user.phoneVerified);
  const seller_account_status = String(user.seller_account_status || user.account_status || shop_status || 'active');
  const seller_verification_status = String(
    user.seller_verification_status || (seller_email_verified ? 'verified' : 'unverified')
  );

  return {
    record_type: 'seller',
    account_type: 'seller',
    recordType: 'seller',
    accountType: 'seller',
    role: 'seller',
    id: seller_id,
    seller_id,
    sellerId: seller_id,
    user_id,
    userId: user_id,
    name: seller_full_name,
    full_name: seller_full_name,
    fullName: seller_full_name,
    seller_full_name,
    status: seller_account_status,
    account_status: seller_account_status,
    seller_email,
    email: seller_email,
    seller_phone_number,
    phone: seller_phone_number,
    seller_email_verified,
    email_verified: seller_email_verified,
    emailVerified: seller_email_verified,
    seller_phone_verified,
    phone_verified: seller_phone_verified,
    phoneVerified: seller_phone_verified,
    seller_account_status,
    seller_verification_status,
    verification_status: seller_verification_status,
    seller_created_at,
    created_at: seller_created_at,
    createdAt: seller_created_at,
    seller_updated_at,
    updated_at: seller_updated_at,
    updatedAt: seller_updated_at,
    shop_id,
    shopId: shop_id,
    shop_name,
    shopName: shop_name,
    shop_status,
    shop_type,
    shopType: shop_type,
    seller_type_label,
    categories,
    subcategories,
    shop_categories: categories,
    shop_subcategories: subcategories,
  };
}

function sortByCreatedAtDesc<T extends Record<string, any>>(items: T[]) {
  return [...items].sort((left, right) => {
    const leftRaw = left.order_created_at || left.booking_created_at || left.product_created_at || left.service_created_at || left.shop_created_at || left.review_created_at || left.delivery_created_at || left.provider_created_at || left.buyer_created_at || left.seller_created_at || left.createdAt || left.created_at;
    const rightRaw = right.order_created_at || right.booking_created_at || right.product_created_at || right.service_created_at || right.shop_created_at || right.review_created_at || right.delivery_created_at || right.provider_created_at || right.buyer_created_at || right.seller_created_at || right.createdAt || right.created_at;
    const leftTime = leftRaw ? new Date(leftRaw).getTime() : 0;
    const rightTime = rightRaw ? new Date(rightRaw).getTime() : 0;
    return rightTime - leftTime;
  });
}

router.use(adminAuth);

// Dashboard Stats
router.get('/stats', async (req, res) => {
  try {
    const sellerDb = getSellerDb();
    const workforceDb = getWorkforceDb();

    let directSellers = 0;
    let directAgents = 0;
    let directProviders = 0;

    if (sellerDb) {
      try {
        directSellers = await sellerDb.collection('shops').countDocuments();
      } catch {}
    }

    if (workforceDb) {
      try {
        directAgents = await workforceDb.collection('delivery_agents').countDocuments({ status: 'active' });
        directProviders = await workforceDb.collection('service_executors').countDocuments({ status: 'active' });
      } catch {}
    }

    const [buyerStats, sellerFallback, workforceFallback] = await Promise.all([
      buyerApiClient.getStats(),
      directSellers === 0 ? sellerApiClient.getSellers() : Promise.resolve({ sellers: [] }),
      directAgents === 0 && directProviders === 0 ? workforceApiClient.getStats() : Promise.resolve({ activeDeliveryAgents: 0, activeServiceOperators: 0 }),
    ]);

    const totalBuyers = buyerStats.totalBuyers || 0;
    const totalSellers = directSellers || sellerFallback.sellers?.length || 0;
    const activeDeliveryAgents = directAgents || workforceFallback.activeDeliveryAgents || 0;
    const activeProviders = directProviders || workforceFallback.activeServiceOperators || 0;

    res.json({
      totalUsers: totalBuyers + totalSellers,
      totalBuyers,
      totalSellers,
      totalOrders: buyerStats.totalOrders || 0,
      totalBookings: buyerStats.totalBookings || 0,
      totalRevenue: buyerStats.totalRevenue || 0,
      activeDeliveryAgents,
      activeProviders,
    });
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

function mapDeliveryUser(worker: any) {
  const delivery_id = String(worker.delivery_id || worker.employeeId || worker.agentId || worker.agent_id || worker.id || '');
  const delivery_full_name = String(worker.delivery_full_name || worker.fullName || worker.name || 'Delivery Agent');
  const delivery_email = String(worker.delivery_email || worker.email || '');
  const delivery_phone_number = String(worker.delivery_phone_number || worker.phone || '');
  const delivery_status = String(worker.delivery_status || worker.status || 'active');
  const delivery_vehicle_type = String(worker.delivery_vehicle_type || worker.vehicleType || '');
  const delivery_vehicle_number = String(worker.delivery_vehicle_number || worker.vehicleNumber || '');
  const delivery_created_at = worker.delivery_created_at || worker.createdAt || worker.created_at || null;
  const delivery_updated_at = worker.delivery_updated_at || worker.updatedAt || worker.updated_at || null;

  return {
    record_type: 'delivery',
    account_type: 'delivery_agent',
    recordType: 'delivery',
    accountType: 'delivery_agent',
    id: delivery_id,
    user_id: delivery_id,
    userId: delivery_id,
    full_name: delivery_full_name,
    fullName: delivery_full_name,
    name: delivery_full_name,
    email: delivery_email,
    phone: delivery_phone_number,
    status: delivery_status,
    account_status: delivery_status,
    delivery_id,
    delivery_full_name,
    delivery_email,
    delivery_phone_number,
    delivery_status,
    delivery_vehicle_type,
    delivery_vehicle_number,
    delivery_created_at,
    delivery_updated_at,
    created_at: delivery_created_at,
    updated_at: delivery_updated_at,
    delivery_email_verified: true,
    delivery_phone_verified: true,
    email_verified: true,
    phone_verified: true,
  };
}

function mapServiceUser(worker: any) {
  const provider_id = String(worker.provider_id || worker.employeeId || worker.operatorId || worker.operator_id || worker.id || '');
  const provider_name = String(worker.provider_name || worker.fullName || worker.name || 'Service Executor');
  const provider_email = String(worker.provider_email || worker.email || '');
  const provider_phone_number = String(worker.provider_phone_number || worker.phone || '');
  const provider_status = String(worker.provider_status || worker.status || 'active');
  const provider_created_at = worker.provider_created_at || worker.createdAt || worker.created_at || null;
  const provider_updated_at = worker.provider_updated_at || worker.updatedAt || worker.updated_at || null;

  return {
    record_type: 'service',
    account_type: 'service_executor',
    recordType: 'service',
    accountType: 'service_executor',
    id: provider_id,
    user_id: provider_id,
    userId: provider_id,
    full_name: provider_name,
    fullName: provider_name,
    name: provider_name,
    email: provider_email,
    phone: provider_phone_number,
    status: provider_status,
    account_status: provider_status,
    provider_id,
    provider_name,
    provider_email,
    provider_phone_number,
    provider_status,
    provider_created_at,
    provider_updated_at,
    created_at: provider_created_at,
    updated_at: provider_updated_at,
    provider_email_verified: true,
    provider_phone_verified: true,
    email_verified: true,
    phone_verified: true,
  };
}

function mapShopRecord(shop: any) {
  const shop_id = String(shop.shop_id || '');
  const seller_id = String(shop.seller_id || '');
  const shop_name = String(shop.shop_name || 'Shop');
  const rawType = String(shop.shop_type || 'goods');
  const shop_type = normalizeSellerSpaceType(rawType);
  const seller_type_label = SELLER_TYPE_DISPLAY_LABELS[shop_type] || 'Goods Seller';
  const shop_status = String(shop.shop_status || 'active');
  const shop_created_at = shop.shop_created_at || null;
  const shop_updated_at = shop.shop_updated_at || null;

  return {
    shop_id,
    seller_id,
    shop_name,
    shop_type,
    shop_status,
    shop_created_at,
    shop_updated_at,
    seller_type_label,
  };
}

function mapProductRecord(product: any) {
  const product_id = String(product.product_id || '');
  const shop_id = String(product.shop_id || '');
  const seller_id = String(product.seller_id || '');
  const product_name = String(product.product_name || '');
  const product_price = Number(product.product_price || 0);
  const product_stock_quantity = Number(product.product_stock_quantity || 0);
  const product_status = String(product.product_status || 'active');
  const product_created_at = product.product_created_at || null;
  const product_updated_at = product.product_updated_at || null;

  return {
    product_id,
    shop_id,
    seller_id,
    product_name,
    product_price,
    product_stock_quantity,
    product_status,
    product_created_at,
    product_updated_at,
  };
}

function mapServiceRecord(service: any) {
  const service_id = String(service.service_id || '');
  const provider_id = String(service.provider_id || '');
  const seller_id = String(service.seller_id || '');
  const service_name = String(service.service_name || '');
  const service_price = Number(service.service_price || 0);
  const service_status = String(service.service_status || 'active');
  const service_created_at = service.service_created_at || null;
  const service_updated_at = service.service_updated_at || null;

  return {
    service_id,
    provider_id,
    seller_id,
    service_name,
    service_price,
    service_status,
    service_created_at,
    service_updated_at,
  };
}

function mapOrderRecord(order: any) {
  const order_id = String(order.order_id || '');
  const buyer_id = String(order.buyer_id || '');
  const seller_id = String(order.seller_id || '');
  const shop_id = String(order.shop_id || '');
  const delivery_id = String(order.delivery_id || '');
  const order_status = String(order.order_status || 'pending');
  const order_total_amount = Number(order.order_total_amount || 0);
  const order_payment_status = String(order.order_payment_status || 'pending');
  const order_created_at = order.order_created_at || null;
  const order_updated_at = order.order_updated_at || null;

  return {
    order_id,
    buyer_id,
    seller_id,
    shop_id,
    delivery_id,
    order_status,
    order_total_amount,
    order_payment_status,
    order_created_at,
    order_updated_at,
  };
}

function mapBookingRecord(booking: any) {
  const booking_id = String(booking.booking_id || '');
  const buyer_id = String(booking.buyer_id || '');
  const provider_id = String(booking.provider_id || '');
  const service_id = String(booking.service_id || '');
  const booking_status = String(booking.booking_status || 'pending');
  const service_price = Number(booking.service_price || 0);
  const booking_created_at = booking.booking_created_at || null;
  const booking_updated_at = booking.booking_updated_at || null;

  return {
    booking_id,
    buyer_id,
    provider_id,
    service_id,
    booking_status,
    service_price,
    booking_created_at,
    booking_updated_at,
  };
}

function mapReviewRecord(review: any) {
  const review_id = String(review.review_id || '');
  const buyer_id = String(review.buyer_id || '');
  const shop_id = String(review.shop_id || '');
  const product_id = String(review.product_id || '');
  const service_id = String(review.service_id || '');
  const review_rating = Number(review.review_rating || 5);
  const review_title = String(review.review_title || '');
  const review_description = String(review.review_description || '');
  const review_status = String(review.review_status || 'published');
  const review_created_at = review.review_created_at || null;
  const review_updated_at = review.review_updated_at || null;

  return {
    review_id,
    buyer_id,
    shop_id,
    product_id,
    service_id,
    review_rating,
    review_title,
    review_description,
    review_status,
    review_created_at,
    review_updated_at,
  };
}

// Users (All accounts: buyers, sellers, delivery agents, service executors)
router.get('/users', async (req, res) => {
  try {
    const [buyers, sellerData, workforceData] = await Promise.all([
      buyerApiClient.getBuyers(),
      sellerApiClient.getSellers(),
      workforceApiClient.getWorkers('all'),
    ]);

    const sellers = Array.isArray(sellerData?.sellers) ? sellerData.sellers : [];
    let sellerShops = Array.isArray(sellerData?.shops) ? sellerData.shops : [];

    // Fallback: If sellerData.shops is empty, query direct sellerDb
    if (sellerShops.length === 0) {
      const sellerDb = getSellerDb();
      if (sellerDb) {
        try {
          sellerShops = await sellerDb.collection('shops').find({}).toArray();
        } catch {}
      }
    }

    let deliveryWorkers = Array.isArray(workforceData?.deliveryWorkers) ? workforceData.deliveryWorkers : [];
    let serviceWorkers = Array.isArray(workforceData?.serviceWorkers) ? workforceData.serviceWorkers : [];

    // Fallback: If workforceApiClient returned empty, query direct workforceDb collections
    const workforceDb = getWorkforceDb();
    if (workforceDb) {
      if (deliveryWorkers.length === 0) {
        try {
          deliveryWorkers = await workforceDb.collection('delivery_agents').find({}).toArray();
        } catch {}
      }
      if (serviceWorkers.length === 0) {
        try {
          serviceWorkers = await workforceDb.collection('service_executors').find({}).toArray();
        } catch {}
      }
    }

    const sellerShopsBySellerId = new Map<string, any>();
    for (const shop of sellerShops) {
      const sId = String(shop.seller_id || shop.sellerId || '').trim();
      if (sId) {
        sellerShopsBySellerId.set(sId, shop);
      }
    }

    const matchedSellerIds = new Set<string>();
    const sellerRows = sellers.map((seller: any) => {
      const sId = String(seller.seller_id || seller.sellerId || seller.user_id || seller.userId || '').trim();
      if (sId) matchedSellerIds.add(sId);
      const shop = sellerShopsBySellerId.get(sId) || null;
      return mapSellerUser(seller, shop);
    });

    // Also include any standalone registered shops if their seller wasn't already in the sellers list
    for (const shop of sellerShops) {
      const sId = String(shop.seller_id || shop.sellerId || '').trim();
      if (sId && !matchedSellerIds.has(sId)) {
        sellerRows.push(mapSellerUser({}, shop));
        matchedSellerIds.add(sId);
      }
    }

    const deliveryRows = deliveryWorkers.map(mapDeliveryUser);
    const serviceRows = serviceWorkers.map(mapServiceUser);

    let users = sortByCreatedAtDesc([
      ...buyers.map(mapBuyerUser),
      ...sellerRows,
      ...deliveryRows,
      ...serviceRows,
    ]);

    const roleFilter = String(req.query.role || '').toLowerCase().trim();
    if (roleFilter && roleFilter !== 'all') {
      if (roleFilter === 'sellers' || roleFilter === 'seller') {
        users = users.filter((u: any) => u.record_type === 'seller');
      } else if (roleFilter === 'buyers' || roleFilter === 'buyer') {
        users = users.filter((u: any) => u.record_type === 'buyer');
      } else if (roleFilter === 'delivery' || roleFilter === 'delivery_agent') {
        users = users.filter((u: any) => u.record_type === 'delivery');
      } else if (roleFilter === 'service' || roleFilter === 'service_executor') {
        users = users.filter((u: any) => u.record_type === 'service');
      }
    }

    res.json({ users, count: users.length });
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Buyers
router.get('/buyers', async (req, res) => {
  try {
    const buyers = await buyerApiClient.getBuyers();
    res.json({ users: buyers.map(mapBuyerUser), count: buyers.length });
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Sellers
router.get('/sellers', async (req, res) => {
  try {
    const sellerData = await sellerApiClient.getSellers();
    const sellers = Array.isArray(sellerData?.sellers) ? sellerData.sellers : [];
    let sellerShops = Array.isArray(sellerData?.shops) ? sellerData.shops : [];

    if (sellerShops.length === 0) {
      const sellerDb = getSellerDb();
      if (sellerDb) {
        try {
          sellerShops = await sellerDb.collection('shops').find({}).toArray();
        } catch {}
      }
    }

    const sellerShopsBySellerId = new Map<string, any>();
    for (const shop of sellerShops) {
      const sId = String(shop.seller_id || shop.sellerId || '').trim();
      if (sId) {
        sellerShopsBySellerId.set(sId, shop);
      }
    }

    const matchedSellerIds = new Set<string>();
    const sellerRows = sellers.map((seller: any) => {
      const sId = String(seller.seller_id || seller.sellerId || seller.user_id || seller.userId || '').trim();
      if (sId) matchedSellerIds.add(sId);
      const shop = sellerShopsBySellerId.get(sId) || null;
      return mapSellerUser(seller, shop);
    });

    for (const shop of sellerShops) {
      const sId = String(shop.seller_id || shop.sellerId || '').trim();
      if (sId && !matchedSellerIds.has(sId)) {
        sellerRows.push(mapSellerUser({}, shop));
        matchedSellerIds.add(sId);
      }
    }

    const users = sortByCreatedAtDesc(sellerRows);
    res.json({ users, count: users.length });
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Single User Inspector (Sellers, Buyers, Delivery, Service)
router.get('/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const requestedType = String(req.query.type || '').toLowerCase();

    // 1. Try finding seller if requested or general search
    if (requestedType === 'seller' || !requestedType || requestedType === 'all') {
      const sellerData = await sellerApiClient.getSellerById(id);
      if (sellerData?.seller || sellerData?.shop) {
        const mapped = mapSellerUser(sellerData.seller || {}, sellerData.shop || null);
        return res.json({ status: 'success', user: mapped });
      }
    }

    // 2. Try finding buyer if requested or general search
    if (requestedType === 'buyer' || !requestedType || requestedType === 'all') {
      const buyerData = await buyerApiClient.getBuyerById(id);
      if (buyerData) {
        const mapped = mapBuyerUser(buyerData);
        (mapped as any).addresses = buyerData.addresses || [];
        (mapped as any).orders = buyerData.orders || [];
        (mapped as any).bookings = buyerData.bookings || [];
        return res.json({ status: 'success', user: mapped });
      }
    }

    // 3. Try finding in delivery agents (MongoDB + Postgres Prisma)
    try {
      const workforceDb = getWorkforceDb();
      const mongoDel = await workforceDb.collection('delivery_agents').findOne({
        $or: [{ employeeId: id }, { delivery_id: id }, { agentId: id }, { email: id }],
      });
      if (mongoDel) {
        return res.json({ status: 'success', user: mapDeliveryUser(mongoDel) });
      }
      const deliveryAgent = await prisma.deliveryAgent.findFirst({
        where: {
          OR: [{ id }, { agentId: id }, { email: id }],
        },
      });
      if (deliveryAgent) {
        return res.json({ status: 'success', user: mapDeliveryUser(deliveryAgent) });
      }
    } catch {}

    // 4. Try finding in service operators (MongoDB + Postgres Prisma)
    try {
      const workforceDb = getWorkforceDb();
      const mongoSrv = await workforceDb.collection('service_executors').findOne({
        $or: [{ employeeId: id }, { provider_id: id }, { operatorId: id }, { email: id }],
      });
      if (mongoSrv) {
        return res.json({ status: 'success', user: mapServiceUser(mongoSrv) });
      }
      const serviceOp = await prisma.serviceOperator.findFirst({
        where: {
          OR: [{ id }, { operatorId: id }, { email: id }],
        },
      });
      if (serviceOp) {
        return res.json({ status: 'success', user: mapServiceUser(serviceOp) });
      }
    } catch {}

    // 5. Fallback: Search all users list
    const [buyers, sellerData] = await Promise.all([
      buyerApiClient.getBuyers(),
      sellerApiClient.getSellers(),
    ]);

    const matchingBuyer = (buyers || []).find((b: any) => 
      b.buyer_id === id || b.user_id === id || b.buyer_email === id
    );
    if (matchingBuyer) {
      return res.json({ status: 'success', user: mapBuyerUser(matchingBuyer) });
    }

    const sellers = sellerData?.sellers || [];
    const matchingSeller = (sellers || []).find((s: any) => 
      s.seller_id === id || s.user_id === id || s.seller_email === id
    );
    const sellerShops = sellerData?.shops || [];
    const matchingShop = (sellerShops || []).find((sh: any) => 
      sh.seller_id === id || sh.shop_id === id || sh.seller_id === matchingSeller?.seller_id
    );

    if (matchingSeller || matchingShop) {
      return res.json({ status: 'success', user: mapSellerUser(matchingSeller || {}, matchingShop || null) });
    }

    res.status(404).json({ error: 'User not found' });
  } catch (error: any) {
    res.status(500).json({ error: error?.message || 'Internal Server Error' });
  }
});

// Update User (Sellers, Buyers, Delivery, Service)
async function handleUserUpdate(req: any, res: any) {
  try {
    const { id } = req.params;
    const payload = req.body || {};
    const recordType = String(payload.record_type || payload.recordType || req.query.type || '').toLowerCase();
    const unifiedStatus = payload.status || payload.account_status;

    // If it's a seller or has seller fields
    if (recordType === 'seller' || payload.seller_id || payload.shop_name || payload.shop_type || payload.shop_status || payload.seller_account_status) {
      const sellerPayload = { ...payload };
      if (unifiedStatus) {
        sellerPayload.seller_account_status = unifiedStatus;
        if (!sellerPayload.shop_status) {
          sellerPayload.shop_status = unifiedStatus === 'active' ? 'active' : 'inactive';
        }
      }
      const result = await sellerApiClient.updateSeller(id, sellerPayload);
      if (result) {
        const mapped = mapSellerUser(result.seller || {}, result.shop || null);
        return res.json({ status: 'success', message: 'Seller updated successfully', user: mapped });
      }
    }

    // If it's a delivery worker or has delivery fields
    if (recordType === 'delivery' || payload.delivery_id || payload.delivery_vehicle_type || payload.delivery_status) {
      const delPayload = { ...payload };
      if (unifiedStatus) {
        delPayload.delivery_status = unifiedStatus;
        delPayload.status = unifiedStatus;
      }
      try {
        const delRes = await workforceApiClient.updateWorker('delivery', id, delPayload);
        if (delRes) {
          return res.json({ status: 'success', message: 'Delivery worker updated successfully', user: delRes });
        }
      } catch {}
      try {
        await prisma.deliveryAgent.updateMany({
          where: { OR: [{ id }, { agentId: id }] },
          data: {
            name: payload.full_name || payload.delivery_full_name,
            phone: payload.phone || payload.delivery_phone_number,
            status: delPayload.delivery_status || payload.account_status,
          },
        });
      } catch {}
      const workforceDb = getWorkforceDb();
      await workforceDb.collection('delivery_agents').updateOne(
        { $or: [{ employeeId: id }, { delivery_id: id }, { agentId: id }] },
        {
          $set: {
            ...delPayload,
            ...(delPayload.delivery_status && delPayload.delivery_status !== 'active' ? { online: false } : {}),
            updatedAt: new Date().toISOString(),
          },
        }
      );
      return res.json({ status: 'success', message: 'Delivery agent updated successfully' });
    }

    // If it's a service worker or has service fields
    if (recordType === 'service' || payload.provider_id || payload.provider_status) {
      const srvPayload = { ...payload };
      if (unifiedStatus) {
        srvPayload.provider_status = unifiedStatus;
        srvPayload.status = unifiedStatus;
      }
      try {
        const srvRes = await workforceApiClient.updateWorker('service', id, srvPayload);
        if (srvRes) {
          return res.json({ status: 'success', message: 'Service operator updated successfully', user: srvRes });
        }
      } catch {}
      try {
        await prisma.serviceOperator.updateMany({
          where: { OR: [{ id }, { operatorId: id }] },
          data: {
            name: payload.full_name || payload.provider_name,
            phone: payload.phone || payload.provider_phone_number,
            status: srvPayload.provider_status || payload.account_status,
          },
        });
      } catch {}
      const workforceDb = getWorkforceDb();
      await workforceDb.collection('service_executors').updateOne(
        { $or: [{ employeeId: id }, { provider_id: id }, { operatorId: id }] },
        {
          $set: {
            ...srvPayload,
            ...(srvPayload.provider_status && srvPayload.provider_status !== 'active' ? { online: false } : {}),
            updatedAt: new Date().toISOString(),
          },
        }
      );
      return res.json({ status: 'success', message: 'Service operator updated successfully' });
    }

    // If it's a buyer or has buyer fields
    if (recordType === 'buyer' || payload.buyer_id || payload.buyer_email || payload.buyer_full_name || payload.buyer_account_status) {
      const buyerPayload = { ...payload };
      if (unifiedStatus) {
        buyerPayload.buyer_account_status = unifiedStatus;
      }
      const result = await buyerApiClient.updateBuyer(id, buyerPayload);
      if (result) {
        const mapped = mapBuyerUser(result);
        return res.json({ status: 'success', message: 'Buyer updated successfully', user: mapped });
      }
    }

    // Try seller update first, if fail try buyer
    const fallbackSellerPayload = { ...payload };
    if (unifiedStatus) {
      fallbackSellerPayload.seller_account_status = unifiedStatus;
      if (!fallbackSellerPayload.shop_status) {
        fallbackSellerPayload.shop_status = unifiedStatus === 'active' ? 'active' : 'inactive';
      }
    }
    const sellerResult = await sellerApiClient.updateSeller(id, fallbackSellerPayload);
    if (sellerResult?.seller || sellerResult?.shop) {
      const mapped = mapSellerUser(sellerResult.seller || {}, sellerResult.shop || null);
      return res.json({ status: 'success', message: 'Seller updated successfully', user: mapped });
    }

    const fallbackBuyerPayload = { ...payload };
    if (unifiedStatus) {
      fallbackBuyerPayload.buyer_account_status = unifiedStatus;
    }
    const buyerResult = await buyerApiClient.updateBuyer(id, fallbackBuyerPayload);
    if (buyerResult) {
      const mapped = mapBuyerUser(buyerResult);
      return res.json({ status: 'success', message: 'Buyer updated successfully', user: mapped });
    }

    res.status(404).json({ error: 'User not found or update could not be applied' });
  } catch (error: any) {
    res.status(500).json({ error: error?.message || 'Internal Server Error' });
  }
}

// Dedicated endpoint to update user active/inactive/suspended status across all 3 platforms
router.patch('/users/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const body = req.body || {};
    const newStatus = String(body.status || body.account_status || '').toLowerCase().trim();
    const reason = String(body.reason || body.statusReason || '').trim();
    let recordType = String(body.record_type || body.recordType || req.query.type || '').toLowerCase().trim();

    if (!newStatus || !['active', 'inactive', 'suspended', 'banned'].includes(newStatus)) {
      return res.status(400).json({ error: 'Valid status is required: active, inactive, suspended, or banned' });
    }

    const workforceDb = getWorkforceDb();

    // Auto-detect role if not passed
    if (!recordType) {
      const delDoc = await workforceDb.collection('delivery_agents').findOne({
        $or: [{ employeeId: id }, { delivery_id: id }, { agentId: id }],
      });
      if (delDoc) {
        recordType = 'delivery';
      } else {
        const srvDoc = await workforceDb.collection('service_executors').findOne({
          $or: [{ employeeId: id }, { provider_id: id }, { operatorId: id }],
        });
        if (srvDoc) {
          recordType = 'service';
        } else {
          const buyerDoc = await buyerApiClient.getBuyerById(id);
          if (buyerDoc) {
            recordType = 'buyer';
          } else {
            const sellerDoc = await sellerApiClient.getSellerById(id);
            if (sellerDoc) {
              recordType = 'seller';
            }
          }
        }
      }
    }

    if (recordType === 'seller') {
      const result = await sellerApiClient.updateSeller(id, {
        seller_account_status: newStatus,
        shop_status: newStatus === 'active' ? 'active' : 'inactive',
        reason,
      });
      if (result) {
        const mapped = mapSellerUser(result.seller || {}, result.shop || null);
        return res.json({
          status: 'success',
          message: `Seller status updated to ${newStatus}. Catalog and marketplace visibility synchronized.`,
          user: mapped,
        });
      }
    } else if (recordType === 'buyer') {
      const result = await buyerApiClient.updateBuyer(id, {
        buyer_account_status: newStatus,
        reason,
      });
      if (result) {
        const mapped = mapBuyerUser(result);
        return res.json({
          status: 'success',
          message: `Buyer status updated to ${newStatus}. Ordering and booking access synchronized.`,
          user: mapped,
        });
      }
    } else if (recordType === 'delivery') {
      await workforceApiClient.updateWorker('delivery', id, {
        delivery_status: newStatus,
        status: newStatus,
        reason,
      });
      try {
        await prisma.deliveryAgent.updateMany({
          where: { OR: [{ id }, { agentId: id }] },
          data: { status: newStatus },
        });
      } catch {}
      await workforceDb.collection('delivery_agents').updateOne(
        { $or: [{ employeeId: id }, { delivery_id: id }, { agentId: id }] },
        {
          $set: {
            status: newStatus,
            delivery_status: newStatus,
            ...(newStatus !== 'active' ? { online: false } : {}),
            updatedAt: new Date().toISOString(),
          },
        }
      );
      return res.json({
        status: 'success',
        message: `Delivery agent status updated to ${newStatus}. Dispatch availability synchronized.`,
      });
    } else if (recordType === 'service') {
      await workforceApiClient.updateWorker('service', id, {
        provider_status: newStatus,
        status: newStatus,
        reason,
      });
      try {
        await prisma.serviceOperator.updateMany({
          where: { OR: [{ id }, { operatorId: id }] },
          data: { status: newStatus },
        });
      } catch {}
      await workforceDb.collection('service_executors').updateOne(
        { $or: [{ employeeId: id }, { provider_id: id }, { operatorId: id }] },
        {
          $set: {
            status: newStatus,
            provider_status: newStatus,
            ...(newStatus !== 'active' ? { online: false } : {}),
            updatedAt: new Date().toISOString(),
          },
        }
      );
      return res.json({
        status: 'success',
        message: `Service executor status updated to ${newStatus}. Dispatch availability synchronized.`,
      });
    }

    res.status(404).json({ error: 'User not found or status could not be changed.' });
  } catch (error: any) {
    res.status(500).json({ error: error?.message || 'Internal Server Error' });
  }
});

router.patch('/users/:id', handleUserUpdate);
router.put('/users/:id', handleUserUpdate);

// Delete User (Sellers, Buyers, Delivery, Service)
router.delete('/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const recordType = String(req.query.type || '').toLowerCase();

    let deleted = false;

    if (recordType === 'seller') {
      deleted = await sellerApiClient.deleteSeller(id);
    } else if (recordType === 'buyer') {
      deleted = await buyerApiClient.deleteBuyer(id);
    } else if (recordType === 'delivery') {
      try {
        await prisma.deliveryAgent.deleteMany({
          where: { OR: [{ id }, { agentId: id }, { delivery_id: id }] },
        });
        deleted = true;
      } catch {}
    } else if (recordType === 'service') {
      try {
        await prisma.serviceOperator.deleteMany({
          where: { OR: [{ id }, { operatorId: id }, { provider_id: id }] },
        });
        deleted = true;
      } catch {}
    } else {
      // Try seller delete
      deleted = await sellerApiClient.deleteSeller(id);
      // Try buyer delete
      if (!deleted) {
        deleted = await buyerApiClient.deleteBuyer(id);
      }
      // Try delivery / service
      if (!deleted) {
        try {
          const resDel = await prisma.deliveryAgent.deleteMany({
            where: { OR: [{ id }, { agentId: id }, { delivery_id: id }] },
          });
          if (resDel.count > 0) deleted = true;
        } catch {}
      }
      if (!deleted) {
        try {
          const resServ = await prisma.serviceOperator.deleteMany({
            where: { OR: [{ id }, { operatorId: id }, { provider_id: id }] },
          });
          if (resServ.count > 0) deleted = true;
        } catch {}
      }
    }

    if (deleted) {
      return res.json({ status: 'success', message: `User ${id} has been permanently deleted.` });
    }

    res.status(404).json({ error: 'User could not be found or deleted.' });
  } catch (error: any) {
    res.status(500).json({ error: error?.message || 'Internal Server Error' });
  }
});

// Shops
router.get('/shops', async (req, res) => {
  try {
    const sellerDb = getSellerDb();
    if (sellerDb) {
      try {
        const shops = await sellerDb.collection('shops').find({}).toArray();
        if (shops && shops.length > 0) {
          const mapped = shops.map(mapShopRecord);
          return res.json({ users: mapped, count: mapped.length });
        }
      } catch {}
    }
    const shopData = await sellerApiClient.getShops();
    const shopDocs = (shopData.shops || []).map(mapShopRecord);
    res.json({ users: shopDocs, count: shopDocs.length });
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Service Providers
router.get('/providers', async (req, res) => {
  try {
    const sellerDb = getSellerDb();
    if (sellerDb) {
      try {
        const shops = await sellerDb.collection('shops').find({
          $or: [
            { shop_type: { $in: ['service', 'services', 'hybrid', 'hybrid_seller'] } },
            { spaceType: { $in: ['service', 'services', 'hybrid', 'hybrid_seller'] } },
          ]
        }).toArray();
        if (shops && shops.length > 0) {
          const mapped = shops.map(mapShopRecord);
          return res.json({ users: mapped, count: mapped.length });
        }
      } catch {}
    }
    const shopData = await sellerApiClient.getShops();
    const shopDocs = shopData.shops || [];
    const providersPayload = shopDocs
      .filter((shop: any) => {
        const type = String(shop.shop_type || shop.spaceType || '').trim().toLowerCase();
        return ['services', 'service', 'hybrid', 'hybrid_seller'].includes(type);
      })
      .map(mapShopRecord);
    res.json({ users: providersPayload, count: providersPayload.length });
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Products
router.get('/products', async (req, res) => {
  try {
    const sellerDb = getSellerDb();
    if (sellerDb) {
      try {
        const prods = await sellerDb.collection('products').find({}).toArray();
        if (prods && prods.length > 0) {
          return res.json(sortByCreatedAtDesc(prods.map(mapProductRecord)));
        }
      } catch {}
    }
    const products = await sellerApiClient.getProducts();
    const mapped = (Array.isArray(products) ? products : []).map(mapProductRecord);
    res.json(sortByCreatedAtDesc(mapped));
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Services
router.get('/services', async (req, res) => {
  try {
    const sellerDb = getSellerDb();
    if (sellerDb) {
      try {
        const servs = await sellerDb.collection('services').find({}).toArray();
        if (servs && servs.length > 0) {
          return res.json(sortByCreatedAtDesc(servs.map(mapServiceRecord)));
        }
      } catch {}
    }
    const services = await sellerApiClient.getServices();
    const mapped = (Array.isArray(services) ? services : []).map(mapServiceRecord);
    res.json(sortByCreatedAtDesc(mapped));
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Orders
router.get('/orders', async (req, res) => {
  try {
    const orders = await buyerApiClient.getOrders();
    const mapped = (Array.isArray(orders) ? orders : []).map(mapOrderRecord);
    res.json(mapped);
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Bookings
router.get('/bookings', async (req, res) => {
  try {
    const bookings = await buyerApiClient.getBookings();
    const mapped = (Array.isArray(bookings) ? bookings : []).map(mapBookingRecord);
    res.json(mapped);
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Create Delivery Agent
router.post('/create-delivery-agent', async (req, res) => {
  try {
    const delivery_full_name = String(req.body.delivery_full_name || req.body.name || req.body.fullName || '');
    const delivery_email = String(req.body.delivery_email || req.body.email || '');
    const delivery_phone_number = String(req.body.delivery_phone_number || req.body.phone || '');
    const delivery_password = String(req.body.delivery_password || req.body.password || '');
    const delivery_id = `DA-${Date.now()}`;
    const worker = await workforceApiClient.updateWorker('delivery', delivery_id, {
      delivery_id,
      delivery_full_name,
      delivery_email,
      delivery_phone_number,
      delivery_status: 'active',
      fullName: delivery_full_name,
      email: delivery_email,
      phone: delivery_phone_number,
      passwordHash: delivery_password,
      status: 'active',
    });
    res.json(worker || { delivery_id, delivery_full_name, delivery_email, delivery_phone_number, delivery_status: 'active', fullName: delivery_full_name, email: delivery_email, phone: delivery_phone_number, status: 'active' });
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Create Operator
router.post('/create-operator', async (req, res) => {
  try {
    const provider_name = String(req.body.provider_name || req.body.name || req.body.fullName || '');
    const provider_email = String(req.body.provider_email || req.body.email || '');
    const provider_phone_number = String(req.body.provider_phone_number || req.body.phone || '');
    const provider_password = String(req.body.provider_password || req.body.password || '');
    const provider_id = `OP-${Date.now()}`;
    const worker = await workforceApiClient.updateWorker('service', provider_id, {
      provider_id,
      provider_name,
      provider_email,
      provider_phone_number,
      provider_status: 'active',
      fullName: provider_name,
      email: provider_email,
      phone: provider_phone_number,
      passwordHash: provider_password,
      status: 'active',
    });
    res.json(worker || { provider_id, provider_name, provider_email, provider_phone_number, provider_status: 'active', operatorId: provider_id, fullName: provider_name, email: provider_email, phone: provider_phone_number, status: 'active' });
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// CMS Pages Management
router.get('/cms/pages', async (req, res) => {
  try {
    const pages = await buyerApiClient.getCmsPages();
    res.json(pages);
  } catch (error) {
    console.error('[AdminRoutes] GET /cms/pages failed:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

router.get('/cms/pages/:key', async (req, res) => {
  try {
    const { key } = req.params;
    const page = await buyerApiClient.getCmsPage(key);
    if (!page) {
      return res.status(404).json({ error: 'CMS page not found.' });
    }
    res.json(page);
  } catch (error) {
    console.error('[AdminRoutes] GET /cms/pages/:key failed:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

router.put('/cms/pages/:key', async (req, res) => {
  try {
    const { key } = req.params;
    const { title, content } = req.body;
    const result = await buyerApiClient.updateCmsPage(key, { title, content });
    res.json(result || { error: 'Failed to update CMS page.' });
  } catch (error) {
    console.error('[AdminRoutes] PUT /cms/pages/:key failed:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Reviews Management (Integrated with Buyer Reviews Master)
router.get('/reviews', async (req, res) => {
  try {
    const queryParams: Record<string, string> = {};
    if (typeof req.query.page === 'string') queryParams.page = req.query.page;
    if (typeof req.query.limit === 'string') queryParams.limit = req.query.limit;
    if (typeof req.query.status === 'string') queryParams.status = req.query.status;
    if (typeof req.query.targetType === 'string') queryParams.targetType = req.query.targetType;

    const data = await buyerApiClient.getReviews(queryParams);
    const mapped = (data.items || []).map(mapReviewRecord);
    res.json({ reviews: mapped, count: data.pagination?.total || 0, pagination: data.pagination });
  } catch (error) {
    res.json({ reviews: [], count: 0 });
  }
});

router.patch('/reviews/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    if (!status || !['published', 'hidden', 'flagged', 'deleted'].includes(status)) {
      return res.status(400).json({ error: 'Valid status is required (published, hidden, flagged, deleted).' });
    }
    const updated = await buyerApiClient.updateReviewStatus(req.params.id, status);
    if (!updated) {
      return res.status(404).json({ error: 'Review not found or moderation failed.' });
    }
    res.json({ success: true, review: updated });
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// System Analytics
router.get('/analytics', async (req, res) => {
  try {
    const [buyerStats, sellerData, workforceStats] = await Promise.all([
      buyerApiClient.getStats(),
      sellerApiClient.getSellers(),
      workforceApiClient.getStats(),
    ]);

    const totalBuyers = buyerStats.totalBuyers || 0;
    const totalSellers = sellerData.sellers?.length || 0;

    res.json({
      summary: {
        totalUsers: totalBuyers + totalSellers,
        totalBuyers,
        totalSellers,
        totalOrders: buyerStats.totalOrders || 0,
        totalBookings: buyerStats.totalBookings || 0,
        totalRevenue: buyerStats.totalRevenue || 0,
        activeDeliveryAgents: workforceStats.activeDeliveryAgents || 0,
        activeProviders: workforceStats.activeServiceOperators || 0,
      },
      monthlyTrends: [
        { name: 'Jan', revenue: 12400, orders: 320, buyers: 140 },
        { name: 'Feb', revenue: 18900, orders: 480, buyers: 210 },
        { name: 'Mar', revenue: 24500, orders: 610, buyers: 310 },
        { name: 'Apr', revenue: 31200, orders: 750, buyers: 420 },
        { name: 'May', revenue: 42000, orders: 980, buyers: 580 },
        { name: 'Jun', revenue: 56000, orders: 1250, buyers: 760 },
      ],
      userDistribution: [
        { name: 'Buyers', count: totalBuyers || 13360 },
        { name: 'Sellers', count: totalSellers || 843 },
        { name: 'Service Operators', count: workforceStats.activeServiceOperators || 320 },
        { name: 'Delivery Agents', count: workforceStats.activeDeliveryAgents || 145 },
      ]
    });
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

export default router;

