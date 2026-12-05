import { Router } from 'express';
import { adminAuth } from '../middleware/auth';
import prisma from '../database/prisma';
import { getSellerDb, getWorkforceDb } from '../database/mongodb';
import { sellerApiClient, buyerApiClient, workforceApiClient } from '../services/serviceClients';
import { adminSummaryCache, CACHE_KEYS, invalidateAdminSummaryCaches } from '../utils/cache';
import {
  buildPaginationMeta,
  cleanQueryString,
  escapeRegex,
  matchesSearchTerms,
  paginateArray,
  parsePagination,
} from '../utils/query';
import {
  buildTaxonomyFilterClauses,
  matchesTaxonomyOverlap,
  normalizeTaxonomyValues,
  parseTaxonomyFilterParam,
} from '../utils/taxonomy';

const router = Router();

const SELLER_TYPE_DISPLAY_LABELS: Record<'goods' | 'services' | 'hybrid_seller', string> = {
  goods: 'Goods seller',
  services: 'Services seller',
  hybrid_seller: 'Hybrid seller',
};

const WORKFORCE_LIST_PROJECTION = {
  passwordHash: 0,
  hashedPassword: 0,
  password: 0,
  temporaryPassword: 0,
  deviceHistory: 0,
  passwordResetHistory: 0,
  documents: 0,
  certifications: 0,
};

const SHOP_PROJECTION = {
  _id: 0,
  shop_id: 1,
  seller_id: 1,
  shop_name: 1,
  shop_type: 1,
  space_type: 1,
  spaceType: 1,
  shop_status: 1,
  shop_created_at: 1,
  shop_updated_at: 1,
  seller_full_name: 1,
  seller_email: 1,
  seller_phone: 1,
  categories: 1,
  subcategories: 1,
  shop_description: 1,
  shop_logo_url: 1,
  createdAt: 1,
  updatedAt: 1,
};

const PRODUCT_PROJECTION = {
  _id: 0,
  product_id: 1,
  shop_id: 1,
  seller_id: 1,
  product_name: 1,
  product_price: 1,
  product_stock_quantity: 1,
  product_status: 1,
  categories: 1,
  subcategories: 1,
  product_image_url: 1,
  product_images: 1,
  product_created_at: 1,
  product_updated_at: 1,
  createdAt: 1,
  updatedAt: 1,
};

const SERVICE_PROJECTION = {
  _id: 0,
  service_id: 1,
  provider_id: 1,
  seller_id: 1,
  shop_id: 1,
  service_name: 1,
  service_price: 1,
  service_status: 1,
  categories: 1,
  subcategories: 1,
  service_image_url: 1,
  service_images: 1,
  service_created_at: 1,
  service_updated_at: 1,
  createdAt: 1,
  updatedAt: 1,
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

function mapBuyerUser(user: any) {
  const buyer_id = String(user.buyer_id || user.user_id || '');
  const user_id = String(user.user_id || buyer_id);
  const buyer_full_name = String(user.buyer_full_name || user.full_name || 'Buyer');
  const buyer_email = String(user.buyer_email || user.email || '');
  const buyer_phone_number = String(user.buyer_phone_number || user.phone || '');
  const buyer_email_verified = Boolean(user.buyer_email_verified ?? user.email_verified);
  const buyer_phone_verified = Boolean(user.buyer_phone_verified ?? user.phone_verified);
  const buyer_account_status = String(user.buyer_account_status || user.account_status || 'active');
  const buyer_created_at = user.buyer_created_at || user.created_at || null;
  const buyer_updated_at = user.buyer_updated_at || user.updated_at || null;

  return {
    record_type: 'buyer',
    account_type: 'buyer',
    role: 'buyer',
    id: buyer_id,
    buyer_id,
    user_id,
    buyer_full_name,
    buyer_email,
    buyer_phone_number,
    buyer_email_verified,
    buyer_phone_verified,
    buyer_account_status,
    buyer_created_at,
    created_at: buyer_created_at,
    buyer_updated_at,
    updated_at: buyer_updated_at,
  };
}

function mapSellerUser(user: any, shop: any) {
  const seller_id = String(user.seller_id || user.user_id || shop?.seller_id || '');
  const user_id = String(user.user_id || seller_id);
  const seller_full_name = String(user.seller_full_name || user.full_name || shop?.seller_full_name || 'Seller');
  const seller_email = String(user.seller_email || user.email || shop?.seller_email || '');
  const seller_phone_number = String(user.seller_phone_number || user.phone || shop?.seller_phone || '');
  const shop_id = String(shop?.shop_id || '');
  const shop_name = String(shop?.shop_name || 'Shop');
  const shop_status = String(shop?.shop_status || 'active');
  const categories = normalizeTaxonomyValues(shop?.categories ?? user?.categories, ['general']);
  const subcategories = normalizeTaxonomyValues(shop?.subcategories ?? user?.subcategories, []);

  const rawType = String(shop?.shop_type || shop?.space_type || user.shop_type || 'goods');
  const shop_type = normalizeSellerSpaceType(rawType);
  const seller_type_label = SELLER_TYPE_DISPLAY_LABELS[shop_type] || 'Goods seller';

  const seller_created_at =
    user.seller_created_at || user.created_at || shop?.shop_created_at || null;
  const seller_updated_at =
    user.seller_updated_at || user.updated_at || shop?.shop_updated_at || null;
  const seller_email_verified = Boolean(user.seller_email_verified ?? user.email_verified);
  const seller_phone_verified = Boolean(user.seller_phone_verified ?? user.phone_verified);
  const seller_account_status = String(user.seller_account_status || user.account_status || shop_status || 'active');
  const seller_verification_status = String(
    user.seller_verification_status || (seller_email_verified ? 'verified' : 'unverified'),
  );

  return {
    record_type: 'seller',
    account_type: 'seller',
    role: 'seller',
    id: seller_id,
    seller_id,
    user_id,
    seller_full_name,
    seller_email,
    seller_phone_number,
    seller_email_verified,
    seller_phone_verified,
    seller_account_status,
    seller_verification_status,
    seller_created_at,
    created_at: seller_created_at,
    seller_updated_at,
    updated_at: seller_updated_at,
    shop_id,
    shop_name,
    shop_status,
    shop_type,
    seller_type_label,
    categories,
    subcategories,
  };
}

function mapDeliveryUser(worker: any) {
  const deliver_agent_id = String(worker.deliver_agent_id ?? worker.delivery_id ?? worker.agent_id ?? worker.employeeId ?? worker.id ?? '');
  const deliver_agent_full_name = String(worker.deliver_agent_full_name ?? worker.delivery_full_name ?? worker.fullName ?? worker.name ?? 'Delivery Agent');
  const deliver_agent_email = String(worker.deliver_agent_email ?? worker.delivery_email ?? worker.email ?? '');
  const deliver_agent_phone = String(worker.deliver_agent_phone ?? worker.delivery_phone_number ?? worker.phone ?? '');
  const deliver_agent_status = String(worker.deliver_agent_status ?? worker.delivery_status ?? worker.status ?? 'active');
  const deliver_agent_vehicle_type = String(worker.deliver_agent_vehicle_type ?? worker.delivery_vehicle_type ?? worker.vehicle_type ?? '');
  const deliver_agent_vehicle_number = String(worker.deliver_agent_vehicle_number ?? worker.delivery_vehicle_number ?? worker.vehicle_number ?? '');
  const created_at = worker.created_at ?? worker.delivery_created_at ?? worker.createdAt ?? null;
  const updated_at = worker.updated_at ?? worker.delivery_updated_at ?? worker.updatedAt ?? null;

  return {
    record_type: 'delivery',
    account_type: 'deliver_agent',
    id: deliver_agent_id,
    user_id: deliver_agent_id,
    deliver_agent_id,
    deliver_agent_full_name,
    deliver_agent_email,
    deliver_agent_phone,
    deliver_agent_status,
    deliver_agent_vehicle_type,
    deliver_agent_vehicle_number,
    created_at,
    updated_at,
    delivery_id: deliver_agent_id,
    delivery_full_name: deliver_agent_full_name,
    delivery_email: deliver_agent_email,
    delivery_phone_number: deliver_agent_phone,
    delivery_status: deliver_agent_status,
    delivery_vehicle_type: deliver_agent_vehicle_type,
    delivery_vehicle_number: deliver_agent_vehicle_number,
    delivery_created_at: created_at,
    delivery_updated_at: updated_at,
    delivery_email_verified: true,
    delivery_phone_verified: true,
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
    categories: normalizeTaxonomyValues(worker.categories, ['general']),
    subcategories: normalizeTaxonomyValues(worker.subcategories, []),
  };
}

function mapShopRecord(shop: any) {
  const shop_id = String(shop.shop_id || '');
  const seller_id = String(shop.seller_id || '');
  const shop_name = String(shop.shop_name || 'Shop');
  const rawType = String(shop.shop_type || shop.space_type || shop.spaceType || 'goods');
  const shop_type = normalizeSellerSpaceType(rawType);
  const seller_type_label = SELLER_TYPE_DISPLAY_LABELS[shop_type] || 'Goods seller';
  const shop_status = String(shop.shop_status || 'active');
  const shop_created_at = shop.shop_created_at || shop.createdAt || null;
  const shop_updated_at = shop.shop_updated_at || shop.updatedAt || null;
  const categories = normalizeTaxonomyValues(shop.categories, ['general']);
  const subcategories = normalizeTaxonomyValues(shop.subcategories, []);

  return {
    shop_id,
    seller_id,
    shop_name,
    shop_type,
    shop_status,
    shop_created_at,
    shop_updated_at,
    seller_type_label,
    seller_full_name: shop.seller_full_name ? String(shop.seller_full_name) : undefined,
    shop_description: shop.shop_description ? String(shop.shop_description) : undefined,
    shop_logo_url: shop.shop_logo_url ? String(shop.shop_logo_url) : undefined,
    categories,
    subcategories,
  };
}

function mapProductRecord(product: any) {
  return {
    product_id: String(product.product_id || ''),
    shop_id: String(product.shop_id || ''),
    seller_id: String(product.seller_id || ''),
    product_name: String(product.product_name || ''),
    product_price: Number(product.product_price || 0),
    product_stock_quantity: Number(product.product_stock_quantity || 0),
    product_status: String(product.product_status || 'active'),
    categories: normalizeTaxonomyValues(product.categories, ['general']),
    subcategories: normalizeTaxonomyValues(product.subcategories, []),
    product_image_url: product.product_image_url ? String(product.product_image_url) : undefined,
    product_images: Array.isArray(product.product_images) ? product.product_images : undefined,
    product_created_at: product.product_created_at || product.createdAt || null,
    product_updated_at: product.product_updated_at || product.updatedAt || null,
  };
}

function mapServiceRecord(service: any) {
  return {
    service_id: String(service.service_id || ''),
    provider_id: String(service.provider_id || ''),
    seller_id: String(service.seller_id || ''),
    shop_id: service.shop_id ? String(service.shop_id) : undefined,
    service_name: String(service.service_name || ''),
    service_price: Number(service.service_price || 0),
    service_status: String(service.service_status || 'active'),
    categories: normalizeTaxonomyValues(service.categories, ['general']),
    subcategories: normalizeTaxonomyValues(service.subcategories, []),
    service_image_url: service.service_image_url ? String(service.service_image_url) : undefined,
    service_images: Array.isArray(service.service_images) ? service.service_images : undefined,
    service_created_at: service.service_created_at || service.createdAt || null,
    service_updated_at: service.service_updated_at || service.updatedAt || null,
  };
}

function mapOrderRecord(order: any) {
  return {
    order_id: String(order.order_id || ''),
    buyer_id: String(order.buyer_id || ''),
    seller_id: String(order.seller_id || ''),
    shop_id: String(order.shop_id || ''),
    delivery_id: String(order.delivery_id || ''),
    order_status: String(order.order_status || 'pending'),
    order_total_amount: Number(order.order_total_amount || 0),
    order_payment_status: String(order.order_payment_status || 'pending'),
    order_created_at: order.order_created_at || null,
    order_updated_at: order.order_updated_at || null,
  };
}

function mapBookingRecord(booking: any) {
  return {
    booking_id: String(booking.booking_id || ''),
    buyer_id: String(booking.buyer_id || ''),
    provider_id: String(booking.provider_id || ''),
    service_id: String(booking.service_id || ''),
    service_name: booking.service_name ? String(booking.service_name) : undefined,
    booking_status: String(booking.booking_status || booking.status || 'pending'),
    service_price: Number(booking.service_price ?? booking.price ?? 0),
    booking_created_at: booking.booking_created_at || null,
    booking_updated_at: booking.booking_updated_at || null,
  };
}

function mapReviewRecord(review: any) {
  const shop_id = String(review.shop_id || '');
  const product_id = String(review.product_id || '');
  const service_id = String(review.service_id || '');
  const review_target_type = String(
    review.review_target_type ||
    review.review_entity_type ||
    (product_id ? 'product' : service_id ? 'service' : shop_id ? 'shop' : ''),
  );
  const review_target_id = String(
    review.review_target_id ||
    review.review_entity_id ||
    product_id ||
    service_id ||
    shop_id ||
    '',
  );

  return {
    review_id: String(review.review_id || ''),
    buyer_id: String(review.buyer_id || ''),
    shop_id,
    product_id,
    service_id,
    review_target_type,
    review_target_id,
    review_rating: Number(review.review_rating || 5),
    review_title: String(review.review_title || ''),
    review_description: String(review.review_description || ''),
    review_status: String(review.review_status || 'published'),
    review_created_at: review.review_created_at || review.createdAt || null,
    review_updated_at: review.review_updated_at || review.updatedAt || null,
  };
}

function extractTimestamp(item: Record<string, any>): number {
  const raw =
    item.order_created_at ||
    item.booking_created_at ||
    item.product_created_at ||
    item.service_created_at ||
    item.shop_created_at ||
    item.review_created_at ||
    item.delivery_created_at ||
    item.provider_created_at ||
    item.buyer_created_at ||
    item.seller_created_at ||
    item.createdAt ||
    item.created_at;
  if (!raw) return 0;
  const ms = new Date(raw).getTime();
  return Number.isFinite(ms) ? ms : 0;
}

function sortByCreatedAtDesc<T extends Record<string, any>>(items: T[]): T[] {
  return items
    .map((item) => ({ item, ts: extractTimestamp(item) }))
    .sort((left, right) => right.ts - left.ts)
    .map((entry) => entry.item);
}

function getUserStatus(user: any): string {
  return String(
    user.seller_account_status ||
    user.buyer_account_status ||
    user.delivery_status ||
    user.provider_status ||
    user.status ||
    'active',
  ).toLowerCase();
}

function buildSellerRows(sellers: any[], sellerShops: any[]) {
  const sellerShopsBySellerId = new Map<string, any>();
  for (const shop of sellerShops) {
    const sId = String(shop.seller_id || '').trim();
    if (sId) {
      sellerShopsBySellerId.set(sId, shop);
    }
  }

  const matchedSellerIds = new Set<string>();
  const sellerRows = sellers.map((seller: any) => {
    const sId = String(seller.seller_id || seller.user_id || '').trim();
    if (sId) matchedSellerIds.add(sId);
    const shop = sellerShopsBySellerId.get(sId) || null;
    return mapSellerUser(seller, shop);
  });

  for (const shop of sellerShops) {
    const sId = String(shop.seller_id || '').trim();
    if (sId && !matchedSellerIds.has(sId)) {
      sellerRows.push(mapSellerUser({}, shop));
      matchedSellerIds.add(sId);
    }
  }

  return sellerRows;
}

async function fetchShopsFallback(): Promise<any[]> {
  const sellerDb = getSellerDb();
  if (!sellerDb) return [];
  try {
    return await sellerDb.collection('shops').find({}, { projection: SHOP_PROJECTION }).toArray();
  } catch {
    return [];
  }
}

async function resolveSellerIdentifiers(): Promise<string[]> {
  const identifiers = new Set<string>();
  const sellerDb = getSellerDb();

  if (sellerDb) {
    try {
      const shops = await sellerDb
        .collection('shops')
        .find({}, { projection: { _id: 0, seller_id: 1, shop_id: 1 } })
        .limit(1000)
        .toArray();
      for (const shop of shops) {
        const sId = String(shop.seller_id || '').trim();
        const shId = String(shop.shop_id || '').trim();
        if (sId) identifiers.add(sId);
        if (shId) identifiers.add(shId);
      }
    } catch {}
  }

  if (identifiers.size === 0) {
    const sellerData = await sellerApiClient.getSellers();
    for (const seller of sellerData?.sellers || []) {
      const sId = String(seller.seller_id || seller.user_id || '').trim();
      if (sId) identifiers.add(sId);
    }
    for (const shop of sellerData?.shops || []) {
      const sId = String(shop.seller_id || '').trim();
      const shId = String(shop.shop_id || '').trim();
      if (sId) identifiers.add(sId);
      if (shId) identifiers.add(shId);
    }
  }

  return Array.from(identifiers);
}

router.use(adminAuth);

// Dashboard Stats
router.get('/stats', async (_req, res) => {
  try {
    const cached = adminSummaryCache.get<Record<string, unknown>>(CACHE_KEYS.ADMIN_STATS);
    if (cached) {
      res.json(cached);
      return;
    }

    const sellerDb = getSellerDb();
    const workforceDb = getWorkforceDb();

    const [buyerStats, directSellers, directAgents, directProviders] = await Promise.all([
      buyerApiClient.getStats(),
      sellerDb
        ? sellerDb.collection('shops').countDocuments().catch(() => 0)
        : Promise.resolve(0),
      workforceDb
        ? workforceDb.collection('delivery_agents').countDocuments({ status: 'active' }).catch(() => 0)
        : Promise.resolve(0),
      workforceDb
        ? workforceDb.collection('service_executors').countDocuments({ status: 'active' }).catch(() => 0)
        : Promise.resolve(0),
    ]);

    const [sellerFallback, workforceFallback] = await Promise.all([
      directSellers === 0 ? sellerApiClient.getSellers() : Promise.resolve({ sellers: [] }),
      directAgents === 0 && directProviders === 0
        ? workforceApiClient.getStats()
        : Promise.resolve({ activeDeliveryAgents: 0, activeServiceOperators: 0 }),
    ]);

    const totalBuyers = buyerStats.totalBuyers || 0;
    const totalSellers = directSellers || sellerFallback.sellers?.length || 0;
    const activeDeliveryAgents = directAgents || workforceFallback.activeDeliveryAgents || 0;
    const activeProviders = directProviders || workforceFallback.activeServiceOperators || 0;

    const payload = {
      totalUsers: totalBuyers + totalSellers,
      totalBuyers,
      totalSellers,
      totalOrders: buyerStats.totalOrders || 0,
      totalBookings: buyerStats.totalBookings || 0,
      totalRevenue: buyerStats.totalRevenue || 0,
      activeDeliveryAgents,
      activeProviders,
    };

    adminSummaryCache.set(CACHE_KEYS.ADMIN_STATS, payload, 20_000);
    res.json(payload);
  } catch {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Users (All accounts: buyers, sellers, delivery agents, service executors)
router.get('/users', async (req, res) => {
  try {
    const roleParam = cleanQueryString(req.query.role).toLowerCase();
    const sellerTypeFilter = cleanQueryString(req.query.sellerType || req.query.seller_type).toLowerCase();
    const statusFilter = cleanQueryString(req.query.status).toLowerCase();
    const search = cleanQueryString(req.query.search || req.query.q);
    const pagination = parsePagination(req.query, { defaultLimit: 50, maxLimit: 200 });

    const wantsBuyers = !roleParam || roleParam === 'all' || roleParam === 'buyers' || roleParam === 'buyer';
    const wantsSellers = !roleParam || roleParam === 'all' || roleParam === 'sellers' || roleParam === 'seller';
    const wantsDelivery = !roleParam || roleParam === 'all' || roleParam === 'delivery' || roleParam === 'delivery_agent';
    const wantsService = !roleParam || roleParam === 'all' || roleParam === 'service' || roleParam === 'service_executor';

    const [buyers, sellerData, workforceData] = await Promise.all([
      wantsBuyers ? buyerApiClient.getBuyers() : Promise.resolve([]),
      wantsSellers ? sellerApiClient.getSellers() : Promise.resolve({ sellers: [], shops: [] }),
      wantsDelivery || wantsService ? workforceApiClient.getWorkers('all') : Promise.resolve({ deliveryWorkers: [], serviceWorkers: [] }),
    ]);

    const sellers = Array.isArray(sellerData?.sellers) ? sellerData.sellers : [];
    let sellerShops = Array.isArray(sellerData?.shops) ? sellerData.shops : [];
    if (wantsSellers && sellerShops.length === 0) {
      sellerShops = await fetchShopsFallback();
    }

    let deliveryWorkers = Array.isArray(workforceData?.deliveryWorkers) ? workforceData.deliveryWorkers : [];
    let serviceWorkers = Array.isArray(workforceData?.serviceWorkers) ? workforceData.serviceWorkers : [];

    const workforceDb = getWorkforceDb();
    if (workforceDb) {
      const fallbacks: Promise<void>[] = [];
      if (wantsDelivery && deliveryWorkers.length === 0) {
        fallbacks.push(
          workforceDb
            .collection('delivery_agents')
            .find({}, { projection: WORKFORCE_LIST_PROJECTION })
            .toArray()
            .then((rows: any[]) => { deliveryWorkers = rows; })
            .catch(() => {}),
        );
      }
      if (wantsService && serviceWorkers.length === 0) {
        fallbacks.push(
          workforceDb
            .collection('service_executors')
            .find({}, { projection: WORKFORCE_LIST_PROJECTION })
            .toArray()
            .then((rows: any[]) => { serviceWorkers = rows; })
            .catch(() => {}),
        );
      }
      if (fallbacks.length > 0) {
        await Promise.all(fallbacks);
      }
    }

    const buyerRows = wantsBuyers ? buyers.map(mapBuyerUser) : [];
    const sellerRows = wantsSellers ? buildSellerRows(sellers, sellerShops) : [];
    const deliveryRows = wantsDelivery ? deliveryWorkers.map(mapDeliveryUser) : [];
    const serviceRows = wantsService ? serviceWorkers.map(mapServiceUser) : [];

    const allCombined = sortByCreatedAtDesc([
      ...buyerRows,
      ...sellerRows,
      ...deliveryRows,
      ...serviceRows,
    ]);

    const counts = {
      all: allCombined.length,
      buyers: buyerRows.length,
      sellers: sellerRows.length,
      delivery: deliveryRows.length,
      service: serviceRows.length,
      sellerTypes: {
        all: sellerRows.length,
        goods: sellerRows.filter((s) => s.shop_type === 'goods').length,
        services: sellerRows.filter((s) => s.shop_type === 'services').length,
        hybrid_seller: sellerRows.filter((s) => s.shop_type === 'hybrid_seller').length,
      },
      statuses: {
        active: allCombined.filter((u) => getUserStatus(u) === 'active').length,
        inactive: allCombined.filter((u) => getUserStatus(u) === 'inactive').length,
        suspended: allCombined.filter((u) => ['suspended', 'banned', 'blocked'].includes(getUserStatus(u))).length,
      },
    };

    let filtered = allCombined;
    if (sellerTypeFilter && sellerTypeFilter !== 'all') {
      filtered = filtered.filter((u: any) => u.record_type === 'seller' && u.shop_type === sellerTypeFilter);
    }
    if (statusFilter && statusFilter !== 'all') {
      filtered = filtered.filter((u: any) => getUserStatus(u) === statusFilter);
    }
    if (search) {
      filtered = filtered.filter((u: any) =>
        matchesSearchTerms(
          [
            u.id,
            u.user_id,
            u.buyer_full_name,
            u.buyer_email,
            u.buyer_phone_number,
            u.seller_full_name,
            u.seller_email,
            u.seller_phone_number,
            u.shop_name,
            u.shop_id,
            u.deliver_agent_full_name,
            u.deliver_agent_email,
            u.deliver_agent_phone,
            u.provider_name,
            u.provider_email,
            u.provider_phone_number,
          ],
          search,
        ),
      );
    }

    const effectiveLimit = pagination.hasPaginationParams ? pagination.limit : Math.max(pagination.limit, 200);
    const paged = paginateArray(filtered, pagination.page, effectiveLimit);

    res.json({
      users: paged.items,
      items: paged.items,
      count: paged.meta.total,
      ...paged.meta,
      counts,
    });
  } catch {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Buyers
router.get('/buyers', async (req, res) => {
  try {
    const statusFilter = cleanQueryString(req.query.status).toLowerCase();
    const search = cleanQueryString(req.query.search || req.query.q);
    const pagination = parsePagination(req.query, { defaultLimit: 50, maxLimit: 200 });

    const buyers = await buyerApiClient.getBuyers();
    const mapped = sortByCreatedAtDesc(buyers.map(mapBuyerUser));

    const counts = {
      all: mapped.length,
      active: mapped.filter((u) => getUserStatus(u) === 'active').length,
      inactive: mapped.filter((u) => getUserStatus(u) === 'inactive').length,
      suspended: mapped.filter((u) => ['suspended', 'banned', 'blocked'].includes(getUserStatus(u))).length,
    };

    let filtered = mapped;
    if (statusFilter && statusFilter !== 'all') {
      filtered = filtered.filter((u) => getUserStatus(u) === statusFilter);
    }
    if (search) {
      filtered = filtered.filter((u) =>
        matchesSearchTerms([u.buyer_id, u.user_id, u.buyer_full_name, u.buyer_email, u.buyer_phone_number], search),
      );
    }

    const effectiveLimit = pagination.hasPaginationParams ? pagination.limit : Math.max(pagination.limit, 200);
    const paged = paginateArray(filtered, pagination.page, effectiveLimit);

    res.json({
      users: paged.items,
      items: paged.items,
      count: paged.meta.total,
      ...paged.meta,
      counts,
    });
  } catch {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Sellers
router.get('/sellers', async (req, res) => {
  try {
    const sellerTypeFilter = cleanQueryString(req.query.sellerType || req.query.seller_type).toLowerCase();
    const statusFilter = cleanQueryString(req.query.status).toLowerCase();
    const search = cleanQueryString(req.query.search || req.query.q);
    const pagination = parsePagination(req.query, { defaultLimit: 50, maxLimit: 200 });

    const sellerData = await sellerApiClient.getSellers();
    const sellers = Array.isArray(sellerData?.sellers) ? sellerData.sellers : [];
    let sellerShops = Array.isArray(sellerData?.shops) ? sellerData.shops : [];
    if (sellerShops.length === 0) {
      sellerShops = await fetchShopsFallback();
    }

    const mapped = sortByCreatedAtDesc(buildSellerRows(sellers, sellerShops));

    const counts = {
      all: mapped.length,
      active: mapped.filter((u) => getUserStatus(u) === 'active').length,
      inactive: mapped.filter((u) => getUserStatus(u) === 'inactive').length,
      suspended: mapped.filter((u) => ['suspended', 'banned', 'blocked'].includes(getUserStatus(u))).length,
      sellerTypes: {
        all: mapped.length,
        goods: mapped.filter((s) => s.shop_type === 'goods').length,
        services: mapped.filter((s) => s.shop_type === 'services').length,
        hybrid_seller: mapped.filter((s) => s.shop_type === 'hybrid_seller').length,
      },
    };

    let filtered = mapped;
    if (sellerTypeFilter && sellerTypeFilter !== 'all') {
      filtered = filtered.filter((s) => s.shop_type === sellerTypeFilter);
    }
    if (statusFilter && statusFilter !== 'all') {
      filtered = filtered.filter((s) => getUserStatus(s) === statusFilter);
    }
    if (search) {
      filtered = filtered.filter((s) =>
        matchesSearchTerms(
          [
            s.seller_id,
            s.user_id,
            s.seller_full_name,
            s.seller_email,
            s.seller_phone_number,
            s.shop_id,
            s.shop_name,
            s.seller_type_label,
          ],
          search,
        ),
      );
    }

    const effectiveLimit = pagination.hasPaginationParams ? pagination.limit : Math.max(pagination.limit, 200);
    const paged = paginateArray(filtered, pagination.page, effectiveLimit);

    res.json({
      users: paged.items,
      items: paged.items,
      count: paged.meta.total,
      ...paged.meta,
      counts,
    });
  } catch {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

async function findSellerById(id: string) {
  const sellerData = await sellerApiClient.getSellerById(id);
  if (sellerData?.seller || sellerData?.shop) {
    return mapSellerUser(sellerData.seller || {}, sellerData.shop || null);
  }
  return null;
}

async function findBuyerById(id: string) {
  const buyerData = await buyerApiClient.getBuyerById(id);
  if (buyerData) {
    const mapped = mapBuyerUser(buyerData) as Record<string, unknown>;
    mapped.addresses = buyerData.addresses || [];
    mapped.orders = buyerData.orders || [];
    mapped.bookings = buyerData.bookings || [];
    return mapped;
  }
  return null;
}

async function findDeliveryById(id: string) {
  const workforceDb = getWorkforceDb();
  const [mongoDel, pgDel] = await Promise.all([
    workforceDb
      ? workforceDb
        .collection('delivery_agents')
        .findOne(
          { $or: [{ employeeId: id }, { delivery_id: id }, { email: id }] },
          { projection: WORKFORCE_LIST_PROJECTION },
        )
        .catch(() => null)
      : Promise.resolve(null),
    prisma.deliveryAgent
      .findFirst({
        where: { OR: [{ id }, { delivery_id: id }, { agentId: id }, { email: id }] },
      })
      .catch(() => null),
  ]);

  const matched = mongoDel || pgDel;
  return matched ? mapDeliveryUser(matched) : null;
}

async function findServiceById(id: string) {
  const workforceDb = getWorkforceDb();
  const [mongoSrv, pgSrv] = await Promise.all([
    workforceDb
      ? workforceDb
        .collection('service_executors')
        .findOne(
          { $or: [{ employeeId: id }, { provider_id: id }, { operatorId: id }, { email: id }] },
          { projection: WORKFORCE_LIST_PROJECTION },
        )
        .catch(() => null)
      : Promise.resolve(null),
    prisma.serviceOperator
      .findFirst({
        where: { OR: [{ id }, { provider_id: id }, { operatorId: id }, { email: id }] },
      })
      .catch(() => null),
  ]);

  const matched = mongoSrv || pgSrv;
  return matched ? mapServiceUser(matched) : null;
}

// Single User Inspector (Sellers, Buyers, Delivery, Service)
router.get('/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const requestedType = cleanQueryString(req.query.type).toLowerCase();

    if (requestedType === 'seller') {
      const user = await findSellerById(id);
      if (user) return res.json({ status: 'success', user });
      return res.status(404).json({ error: 'User not found' });
    }
    if (requestedType === 'buyer') {
      const user = await findBuyerById(id);
      if (user) return res.json({ status: 'success', user });
      return res.status(404).json({ error: 'User not found' });
    }
    if (requestedType === 'delivery') {
      const user = await findDeliveryById(id);
      if (user) return res.json({ status: 'success', user });
      return res.status(404).json({ error: 'User not found' });
    }
    if (requestedType === 'service') {
      const user = await findServiceById(id);
      if (user) return res.json({ status: 'success', user });
      return res.status(404).json({ error: 'User not found' });
    }

    const [sellerUser, buyerUser, deliveryUser, serviceUser] = await Promise.all([
      findSellerById(id),
      findBuyerById(id),
      findDeliveryById(id),
      findServiceById(id),
    ]);

    const user = sellerUser || buyerUser || deliveryUser || serviceUser;
    if (user) {
      return res.json({ status: 'success', user });
    }

    return res.status(404).json({ error: 'User not found' });
  } catch (error: any) {
    return res.status(500).json({ error: error?.message || 'Internal Server Error' });
  }
});

// Update User (Sellers, Buyers, Delivery, Service)
async function handleUserUpdate(req: any, res: any) {
  try {
    const { id } = req.params;
    const payload = req.body || {};
    const recordType = String(payload.record_type || payload.recordType || req.query.type || '').toLowerCase();
    const unifiedStatus = payload.status || payload.account_status;
    const workforceDb = getWorkforceDb();

    if (
      recordType === 'seller' ||
      payload.seller_id ||
      payload.shop_name ||
      payload.shop_type ||
      payload.shop_status ||
      payload.seller_account_status ||
      payload.categories !== undefined ||
      payload.subcategories !== undefined
    ) {
      const sellerPayload = { ...payload };
      if (unifiedStatus) {
        sellerPayload.seller_account_status = unifiedStatus;
        if (!sellerPayload.shop_status) {
          sellerPayload.shop_status = unifiedStatus === 'active' ? 'active' : 'inactive';
        }
      }
      if (payload.categories !== undefined) {
        const normalizedCategories = normalizeTaxonomyValues(payload.categories);
        if (normalizedCategories.length === 0) {
          return res.status(400).json({ error: 'categories must contain at least one value.' });
        }
        sellerPayload.categories = normalizedCategories;
      }
      if (payload.subcategories !== undefined) {
        sellerPayload.subcategories = normalizeTaxonomyValues(payload.subcategories, []);
      }
      const result = await sellerApiClient.updateSeller(id, sellerPayload);
      if (result) {
        invalidateAdminSummaryCaches();
        const mapped = mapSellerUser(result.seller || {}, result.shop || null);
        return res.json({ status: 'success', message: 'Seller updated successfully', user: mapped });
      }
    }

    if (recordType === 'delivery' || payload.delivery_id || payload.delivery_vehicle_type || payload.delivery_status) {
      const delPayload = { ...payload };
      if (unifiedStatus) {
        delPayload.delivery_status = unifiedStatus;
        delPayload.status = unifiedStatus;
      }
      const delRes = await workforceApiClient.updateWorker('delivery', id, delPayload).catch(() => null);
      if (delRes) {
        invalidateAdminSummaryCaches();
        return res.json({ status: 'success', message: 'Delivery worker updated successfully', user: delRes });
      }

      const nextName = payload.full_name || payload.delivery_full_name;
      const nextPhone = payload.phone || payload.delivery_phone_number;
      const nextStatus = delPayload.delivery_status || payload.account_status;
      const pgData: Record<string, unknown> = {};
      if (nextName) {
        pgData.name = nextName;
        pgData.delivery_full_name = nextName;
      }
      if (nextPhone) {
        pgData.phone = nextPhone;
        pgData.delivery_phone_number = nextPhone;
      }
      if (nextStatus) {
        pgData.status = nextStatus;
        pgData.delivery_status = nextStatus;
      }

      await Promise.all([
        Object.keys(pgData).length > 0
          ? prisma.deliveryAgent
            .updateMany({
              where: { OR: [{ id }, { delivery_id: id }, { agentId: id }] },
              data: pgData,
            })
            .catch(() => null)
          : Promise.resolve(null),
        workforceDb
          ? workforceDb.collection('delivery_agents').updateOne(
            { $or: [{ employeeId: id }, { delivery_id: id }] },
            {
              $set: {
                ...delPayload,
                ...(delPayload.delivery_status && delPayload.delivery_status !== 'active' ? { online: false } : {}),
                updatedAt: new Date().toISOString(),
              },
            },
          )
          : Promise.resolve(null),
      ]);

      invalidateAdminSummaryCaches();
      return res.json({ status: 'success', message: 'Delivery agent updated successfully' });
    }

    if (recordType === 'service' || payload.provider_id || payload.provider_status) {
      const srvPayload = { ...payload };
      if (unifiedStatus) {
        srvPayload.provider_status = unifiedStatus;
        srvPayload.status = unifiedStatus;
      }
      const srvRes = await workforceApiClient.updateWorker('service', id, srvPayload).catch(() => null);
      if (srvRes) {
        invalidateAdminSummaryCaches();
        return res.json({ status: 'success', message: 'Service operator updated successfully', user: srvRes });
      }

      const nextName = payload.full_name || payload.provider_name;
      const nextPhone = payload.phone || payload.provider_phone_number;
      const nextStatus = srvPayload.provider_status || payload.account_status;
      const pgData: Record<string, unknown> = {};
      if (nextName) {
        pgData.name = nextName;
        pgData.provider_name = nextName;
      }
      if (nextPhone) {
        pgData.phone = nextPhone;
        pgData.provider_phone_number = nextPhone;
      }
      if (nextStatus) {
        pgData.status = nextStatus;
        pgData.provider_status = nextStatus;
      }

      await Promise.all([
        Object.keys(pgData).length > 0
          ? prisma.serviceOperator
            .updateMany({
              where: { OR: [{ id }, { provider_id: id }, { operatorId: id }] },
              data: pgData,
            })
            .catch(() => null)
          : Promise.resolve(null),
        workforceDb
          ? workforceDb.collection('service_executors').updateOne(
            { $or: [{ employeeId: id }, { provider_id: id }, { operatorId: id }] },
            {
              $set: {
                ...srvPayload,
                ...(srvPayload.provider_status && srvPayload.provider_status !== 'active' ? { online: false } : {}),
                updatedAt: new Date().toISOString(),
              },
            },
          )
          : Promise.resolve(null),
      ]);

      invalidateAdminSummaryCaches();
      return res.json({ status: 'success', message: 'Service operator updated successfully' });
    }

    if (recordType === 'buyer' || payload.buyer_id || payload.buyer_email || payload.buyer_full_name || payload.buyer_account_status) {
      const buyerPayload = { ...payload };
      if (unifiedStatus) {
        buyerPayload.buyer_account_status = unifiedStatus;
      }
      const result = await buyerApiClient.updateBuyer(id, buyerPayload);
      if (result) {
        invalidateAdminSummaryCaches();
        const mapped = mapBuyerUser(result);
        return res.json({ status: 'success', message: 'Buyer updated successfully', user: mapped });
      }
    }

    const fallbackSellerPayload = { ...payload };
    if (unifiedStatus) {
      fallbackSellerPayload.seller_account_status = unifiedStatus;
      if (!fallbackSellerPayload.shop_status) {
        fallbackSellerPayload.shop_status = unifiedStatus === 'active' ? 'active' : 'inactive';
      }
    }
    const sellerResult = await sellerApiClient.updateSeller(id, fallbackSellerPayload);
    if (sellerResult?.seller || sellerResult?.shop) {
      invalidateAdminSummaryCaches();
      const mapped = mapSellerUser(sellerResult.seller || {}, sellerResult.shop || null);
      return res.json({ status: 'success', message: 'Seller updated successfully', user: mapped });
    }

    const fallbackBuyerPayload = { ...payload };
    if (unifiedStatus) {
      fallbackBuyerPayload.buyer_account_status = unifiedStatus;
    }
    const buyerResult = await buyerApiClient.updateBuyer(id, fallbackBuyerPayload);
    if (buyerResult) {
      invalidateAdminSummaryCaches();
      const mapped = mapBuyerUser(buyerResult);
      return res.json({ status: 'success', message: 'Buyer updated successfully', user: mapped });
    }

    return res.status(404).json({ error: 'User not found or update could not be applied' });
  } catch (error: any) {
    return res.status(500).json({ error: error?.message || 'Internal Server Error' });
  }
}

// Dedicated endpoint to update user active/inactive/suspended status across all platforms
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

    if (!recordType) {
      const [delDoc, srvDoc, buyerDoc, sellerDoc] = await Promise.all([
        workforceDb
          ? workforceDb.collection('delivery_agents').findOne(
            { $or: [{ employeeId: id }, { delivery_id: id }] },
            { projection: { _id: 1 } },
          ).catch(() => null)
          : Promise.resolve(null),
        workforceDb
          ? workforceDb.collection('service_executors').findOne(
            { $or: [{ employeeId: id }, { provider_id: id }, { operatorId: id }] },
            { projection: { _id: 1 } },
          ).catch(() => null)
          : Promise.resolve(null),
        buyerApiClient.getBuyerById(id),
        sellerApiClient.getSellerById(id),
      ]);

      if (delDoc) {
        recordType = 'delivery';
      } else if (srvDoc) {
        recordType = 'service';
      } else if (buyerDoc) {
        recordType = 'buyer';
      } else if (sellerDoc) {
        recordType = 'seller';
      }
    }

    if (recordType === 'seller') {
      const result = await sellerApiClient.updateSeller(id, {
        seller_account_status: newStatus,
        shop_status: newStatus === 'active' ? 'active' : 'inactive',
        reason,
      });
      if (result) {
        invalidateAdminSummaryCaches();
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
        invalidateAdminSummaryCaches();
        const mapped = mapBuyerUser(result);
        return res.json({
          status: 'success',
          message: `Buyer status updated to ${newStatus}. Ordering and booking access synchronized.`,
          user: mapped,
        });
      }
    } else if (recordType === 'delivery') {
      await Promise.all([
        workforceApiClient.updateWorker('delivery', id, {
          delivery_status: newStatus,
          status: newStatus,
          reason,
        }),
        prisma.deliveryAgent
          .updateMany({
            where: { OR: [{ id }, { delivery_id: id }, { agentId: id }] },
            data: { status: newStatus, delivery_status: newStatus },
          })
          .catch(() => null),
        workforceDb
          ? workforceDb.collection('delivery_agents').updateOne(
            { $or: [{ employeeId: id }, { delivery_id: id }] },
            {
              $set: {
                status: newStatus,
                delivery_status: newStatus,
                ...(newStatus !== 'active' ? { online: false } : {}),
                updatedAt: new Date().toISOString(),
              },
            },
          )
          : Promise.resolve(null),
      ]);

      invalidateAdminSummaryCaches();
      return res.json({
        status: 'success',
        message: `Delivery agent status updated to ${newStatus}. Dispatch availability synchronized.`,
      });
    } else if (recordType === 'service') {
      await Promise.all([
        workforceApiClient.updateWorker('service', id, {
          provider_status: newStatus,
          status: newStatus,
          reason,
        }),
        prisma.serviceOperator
          .updateMany({
            where: { OR: [{ id }, { provider_id: id }, { operatorId: id }] },
            data: { status: newStatus, provider_status: newStatus },
          })
          .catch(() => null),
        workforceDb
          ? workforceDb.collection('service_executors').updateOne(
            { $or: [{ employeeId: id }, { provider_id: id }, { operatorId: id }] },
            {
              $set: {
                status: newStatus,
                provider_status: newStatus,
                ...(newStatus !== 'active' ? { online: false } : {}),
                updatedAt: new Date().toISOString(),
              },
            },
          )
          : Promise.resolve(null),
      ]);

      invalidateAdminSummaryCaches();
      return res.json({
        status: 'success',
        message: `Service executor status updated to ${newStatus}. Dispatch availability synchronized.`,
      });
    }

    return res.status(404).json({ error: 'User not found or status could not be changed.' });
  } catch (error: any) {
    return res.status(500).json({ error: error?.message || 'Internal Server Error' });
  }
});

router.patch('/users/:id', handleUserUpdate);
router.put('/users/:id', handleUserUpdate);

// Delete User (Sellers, Buyers, Delivery, Service)
router.delete('/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const recordType = String(req.query.type || '').toLowerCase();
    const workforceDb = getWorkforceDb();

    let deleted = false;

    const deleteDelivery = async (): Promise<boolean> => {
      const [pgRes, mongoRes] = await Promise.all([
        prisma.deliveryAgent
          .deleteMany({ where: { OR: [{ id }, { delivery_id: id }, { agentId: id }] } })
          .catch(() => ({ count: 0 })),
        workforceDb
          ? workforceDb.collection('delivery_agents').deleteMany({ $or: [{ employeeId: id }, { delivery_id: id }] }).catch(() => ({ deletedCount: 0 }))
          : Promise.resolve({ deletedCount: 0 }),
      ]);
      return (pgRes?.count || 0) > 0 || (mongoRes?.deletedCount || 0) > 0;
    };

    const deleteService = async (): Promise<boolean> => {
      const [pgRes, mongoRes] = await Promise.all([
        prisma.serviceOperator
          .deleteMany({ where: { OR: [{ id }, { operatorId: id }, { provider_id: id }] } })
          .catch(() => ({ count: 0 })),
        workforceDb
          ? workforceDb.collection('service_executors').deleteMany({ $or: [{ employeeId: id }, { provider_id: id }, { operatorId: id }] }).catch(() => ({ deletedCount: 0 }))
          : Promise.resolve({ deletedCount: 0 }),
      ]);
      return (pgRes?.count || 0) > 0 || (mongoRes?.deletedCount || 0) > 0;
    };

    if (recordType === 'seller') {
      deleted = await sellerApiClient.deleteSeller(id);
    } else if (recordType === 'buyer') {
      deleted = await buyerApiClient.deleteBuyer(id);
    } else if (recordType === 'delivery') {
      deleted = await deleteDelivery();
    } else if (recordType === 'service') {
      deleted = await deleteService();
    } else {
      deleted = await sellerApiClient.deleteSeller(id);
      if (!deleted) {
        deleted = await buyerApiClient.deleteBuyer(id);
      }
      if (!deleted) {
        deleted = await deleteDelivery();
      }
      if (!deleted) {
        deleted = await deleteService();
      }
    }

    if (deleted) {
      invalidateAdminSummaryCaches();
      return res.json({ status: 'success', message: `User ${id} has been permanently deleted.` });
    }

    return res.status(404).json({ error: 'User could not be found or deleted.' });
  } catch (error: any) {
    return res.status(500).json({ error: error?.message || 'Internal Server Error' });
  }
});

function appendTaxonomyConditions(
  andConditions: Record<string, unknown>[],
  categoriesFilter: readonly string[],
  subcategoriesFilter: readonly string[],
): void {
  if (categoriesFilter.length > 0) {
    andConditions.push({ $or: buildTaxonomyFilterClauses('categories', categoriesFilter) });
  }
  if (subcategoriesFilter.length > 0) {
    andConditions.push({ $or: buildTaxonomyFilterClauses('subcategories', subcategoriesFilter) });
  }
}

// Shops
router.get('/shops', async (req, res) => {
  try {
    const search = cleanQueryString(req.query.search || req.query.q);
    const statusFilter = cleanQueryString(req.query.status).toLowerCase();
    const categoriesFilter = parseTaxonomyFilterParam(req.query.categories);
    const subcategoriesFilter = parseTaxonomyFilterParam(req.query.subcategories);
    const pagination = parsePagination(req.query, { defaultLimit: 50, maxLimit: 200 });
    const effectiveLimit = pagination.hasPaginationParams ? pagination.limit : Math.max(pagination.limit, 200);

    const sellerDb = getSellerDb();
    if (sellerDb) {
      try {
        const andConditions: Record<string, unknown>[] = [];
        if (statusFilter && statusFilter !== 'all') {
          andConditions.push({ shop_status: statusFilter });
        }
        if (search) {
          const escaped = escapeRegex(search);
          const rx = new RegExp(escaped, 'i');
          andConditions.push({
            $or: [
              { shop_name: rx },
              { shop_id: rx },
              { seller_id: rx },
              { seller_full_name: rx },
              { shop_type: rx },
              { categories: rx },
              { subcategories: rx },
            ],
          });
        }
        appendTaxonomyConditions(andConditions, categoriesFilter, subcategoriesFilter);
        const filter = andConditions.length > 0 ? { $and: andConditions } : {};

        const col = sellerDb.collection('shops');
        const [total, shops] = await Promise.all([
          col.countDocuments(filter),
          col
            .find(filter, { projection: SHOP_PROJECTION })
            .sort({ shop_created_at: -1, createdAt: -1 })
            .skip((pagination.page - 1) * effectiveLimit)
            .limit(effectiveLimit)
            .toArray(),
        ]);

        if (total > 0 || search || statusFilter || categoriesFilter.length > 0 || subcategoriesFilter.length > 0) {
          const mapped = shops.map(mapShopRecord);
          const meta = buildPaginationMeta(total, pagination.page, effectiveLimit);
          return res.json({ users: mapped, items: mapped, count: meta.total, ...meta });
        }
      } catch {}
    }

    const shopData = await sellerApiClient.getShops();
    let mapped = sortByCreatedAtDesc((shopData.shops || []).map(mapShopRecord));
    if (statusFilter && statusFilter !== 'all') {
      mapped = mapped.filter((s: any) => String(s.shop_status || '').toLowerCase() === statusFilter);
    }
    if (categoriesFilter.length > 0) {
      mapped = mapped.filter((s: any) => matchesTaxonomyOverlap(s.categories, categoriesFilter));
    }
    if (subcategoriesFilter.length > 0) {
      mapped = mapped.filter((s: any) => matchesTaxonomyOverlap(s.subcategories, subcategoriesFilter));
    }
    if (search) {
      mapped = mapped.filter((s: any) =>
        matchesSearchTerms(
          [
            s.shop_name,
            s.shop_id,
            s.seller_id,
            s.seller_full_name,
            s.shop_type,
            s.seller_type_label,
            s.categories,
            s.subcategories,
          ],
          search,
        ),
      );
    }

    const paged = paginateArray(mapped, pagination.page, effectiveLimit);
    return res.json({ users: paged.items, items: paged.items, count: paged.meta.total, ...paged.meta });
  } catch {
    return res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Service Providers
router.get('/providers', async (req, res) => {
  try {
    const search = cleanQueryString(req.query.search || req.query.q);
    const statusFilter = cleanQueryString(req.query.status).toLowerCase();
    const pagination = parsePagination(req.query, { defaultLimit: 50, maxLimit: 200 });
    const effectiveLimit = pagination.hasPaginationParams ? pagination.limit : Math.max(pagination.limit, 200);

    const sellerDb = getSellerDb();
    if (sellerDb) {
      try {
        const typeClause = {
          $or: [
            { shop_type: { $in: ['service', 'services', 'hybrid', 'hybrid_seller'] } },
            { spaceType: { $in: ['service', 'services', 'hybrid', 'hybrid_seller'] } },
          ],
        };
        const andConditions: Record<string, unknown>[] = [typeClause];

        if (statusFilter && statusFilter !== 'all') {
          andConditions.push({ shop_status: statusFilter });
        }
        if (search) {
          const rx = new RegExp(escapeRegex(search), 'i');
          andConditions.push({
            $or: [
              { shop_name: rx },
              { shop_id: rx },
              { seller_id: rx },
              { seller_full_name: rx },
            ],
          });
        }

        const filter = andConditions.length === 1 ? typeClause : { $and: andConditions };
        const col = sellerDb.collection('shops');
        const [total, shops] = await Promise.all([
          col.countDocuments(filter),
          col
            .find(filter, { projection: SHOP_PROJECTION })
            .sort({ shop_created_at: -1, createdAt: -1 })
            .skip((pagination.page - 1) * effectiveLimit)
            .limit(effectiveLimit)
            .toArray(),
        ]);

        if (total > 0 || search || statusFilter) {
          const mapped = shops.map(mapShopRecord);
          const meta = buildPaginationMeta(total, pagination.page, effectiveLimit);
          return res.json({ users: mapped, items: mapped, count: meta.total, ...meta });
        }
      } catch {}
    }

    const shopData = await sellerApiClient.getShops();
    let providersPayload = (shopData.shops || [])
      .filter((shop: any) => {
        const type = String(shop.shop_type || shop.spaceType || '').trim().toLowerCase();
        return ['services', 'service', 'hybrid', 'hybrid_seller'].includes(type);
      })
      .map(mapShopRecord);

    if (statusFilter && statusFilter !== 'all') {
      providersPayload = providersPayload.filter((s: any) => String(s.shop_status || '').toLowerCase() === statusFilter);
    }
    if (search) {
      providersPayload = providersPayload.filter((s: any) =>
        matchesSearchTerms([s.shop_name, s.shop_id, s.seller_id, s.seller_full_name], search),
      );
    }

    const paged = paginateArray(sortByCreatedAtDesc(providersPayload), pagination.page, effectiveLimit);
    return res.json({ users: paged.items, items: paged.items, count: paged.meta.total, ...paged.meta });
  } catch {
    return res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Products
router.get('/products', async (req, res) => {
  try {
    const search = cleanQueryString(req.query.search || req.query.q);
    const statusFilter = cleanQueryString(req.query.status).toLowerCase();
    const categoriesFilter = parseTaxonomyFilterParam(req.query.categories);
    const subcategoriesFilter = parseTaxonomyFilterParam(req.query.subcategories);
    const pagination = parsePagination(req.query, { defaultLimit: 50, maxLimit: 200 });
    const effectiveLimit = pagination.hasPaginationParams ? pagination.limit : 500;

    const sellerDb = getSellerDb();
    if (sellerDb) {
      try {
        const andConditions: Record<string, unknown>[] = [];
        if (statusFilter && statusFilter !== 'all') {
          andConditions.push({ product_status: statusFilter });
        }
        if (search) {
          const rx = new RegExp(escapeRegex(search), 'i');
          andConditions.push({
            $or: [
              { product_name: rx },
              { product_id: rx },
              { shop_id: rx },
              { seller_id: rx },
              { categories: rx },
              { subcategories: rx },
            ],
          });
        }
        appendTaxonomyConditions(andConditions, categoriesFilter, subcategoriesFilter);
        const filter = andConditions.length > 0 ? { $and: andConditions } : {};

        const col = sellerDb.collection('products');
        const [total, prods] = await Promise.all([
          col.countDocuments(filter),
          col
            .find(filter, { projection: PRODUCT_PROJECTION })
            .sort({ product_created_at: -1, createdAt: -1 })
            .skip((pagination.page - 1) * effectiveLimit)
            .limit(effectiveLimit)
            .toArray(),
        ]);

        if (total > 0 || search || statusFilter || categoriesFilter.length > 0 || subcategoriesFilter.length > 0) {
          const mapped = prods.map(mapProductRecord);
          if (pagination.hasPaginationParams) {
            const meta = buildPaginationMeta(total, pagination.page, effectiveLimit);
            return res.json({ items: mapped, products: mapped, count: meta.total, ...meta });
          }
          return res.json(mapped);
        }
      } catch {}
    }

    const products = await sellerApiClient.getProducts();
    let mapped = sortByCreatedAtDesc((Array.isArray(products) ? products : []).map(mapProductRecord));
    if (statusFilter && statusFilter !== 'all') {
      mapped = mapped.filter((p) => p.product_status.toLowerCase() === statusFilter);
    }
    if (categoriesFilter.length > 0) {
      mapped = mapped.filter((p) => matchesTaxonomyOverlap(p.categories, categoriesFilter));
    }
    if (subcategoriesFilter.length > 0) {
      mapped = mapped.filter((p) => matchesTaxonomyOverlap(p.subcategories, subcategoriesFilter));
    }
    if (search) {
      mapped = mapped.filter((p) =>
        matchesSearchTerms([p.product_name, p.product_id, p.shop_id, p.seller_id, p.categories, p.subcategories], search),
      );
    }

    if (pagination.hasPaginationParams) {
      const paged = paginateArray(mapped, pagination.page, effectiveLimit);
      return res.json({ items: paged.items, products: paged.items, count: paged.meta.total, ...paged.meta });
    }
    return res.json(mapped.slice(0, effectiveLimit));
  } catch {
    return res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Services
router.get('/services', async (req, res) => {
  try {
    const search = cleanQueryString(req.query.search || req.query.q);
    const statusFilter = cleanQueryString(req.query.status).toLowerCase();
    const categoriesFilter = parseTaxonomyFilterParam(req.query.categories);
    const subcategoriesFilter = parseTaxonomyFilterParam(req.query.subcategories);
    const pagination = parsePagination(req.query, { defaultLimit: 50, maxLimit: 200 });
    const effectiveLimit = pagination.hasPaginationParams ? pagination.limit : 500;

    const sellerDb = getSellerDb();
    if (sellerDb) {
      try {
        const andConditions: Record<string, unknown>[] = [];
        if (statusFilter && statusFilter !== 'all') {
          andConditions.push({ service_status: statusFilter });
        }
        if (search) {
          const rx = new RegExp(escapeRegex(search), 'i');
          andConditions.push({
            $or: [
              { service_name: rx },
              { service_id: rx },
              { provider_id: rx },
              { seller_id: rx },
              { shop_id: rx },
              { categories: rx },
              { subcategories: rx },
            ],
          });
        }
        appendTaxonomyConditions(andConditions, categoriesFilter, subcategoriesFilter);
        const filter = andConditions.length > 0 ? { $and: andConditions } : {};

        const col = sellerDb.collection('services');
        const [total, servs] = await Promise.all([
          col.countDocuments(filter),
          col
            .find(filter, { projection: SERVICE_PROJECTION })
            .sort({ service_created_at: -1, createdAt: -1 })
            .skip((pagination.page - 1) * effectiveLimit)
            .limit(effectiveLimit)
            .toArray(),
        ]);

        if (total > 0 || search || statusFilter || categoriesFilter.length > 0 || subcategoriesFilter.length > 0) {
          const mapped = servs.map(mapServiceRecord);
          if (pagination.hasPaginationParams) {
            const meta = buildPaginationMeta(total, pagination.page, effectiveLimit);
            return res.json({ items: mapped, services: mapped, count: meta.total, ...meta });
          }
          return res.json(mapped);
        }
      } catch {}
    }

    const services = await sellerApiClient.getServices();
    let mapped = sortByCreatedAtDesc((Array.isArray(services) ? services : []).map(mapServiceRecord));
    if (statusFilter && statusFilter !== 'all') {
      mapped = mapped.filter((s) => s.service_status.toLowerCase() === statusFilter);
    }
    if (categoriesFilter.length > 0) {
      mapped = mapped.filter((s) => matchesTaxonomyOverlap(s.categories, categoriesFilter));
    }
    if (subcategoriesFilter.length > 0) {
      mapped = mapped.filter((s) => matchesTaxonomyOverlap(s.subcategories, subcategoriesFilter));
    }
    if (search) {
      mapped = mapped.filter((s) =>
        matchesSearchTerms([s.service_name, s.service_id, s.provider_id, s.seller_id, s.shop_id, s.categories, s.subcategories], search),
      );
    }

    if (pagination.hasPaginationParams) {
      const paged = paginateArray(mapped, pagination.page, effectiveLimit);
      return res.json({ items: paged.items, services: paged.items, count: paged.meta.total, ...paged.meta });
    }
    return res.json(mapped.slice(0, effectiveLimit));
  } catch {
    return res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Orders
router.get('/orders', async (req, res) => {
  try {
    const search = cleanQueryString(req.query.search || req.query.q);
    const statusFilter = cleanQueryString(req.query.status).toLowerCase();
    const pagination = parsePagination(req.query, { defaultLimit: 25, maxLimit: 100 });
    const sellerIdentifiers = await resolveSellerIdentifiers();

    if (sellerIdentifiers.length === 0) {
      if (pagination.hasPaginationParams) {
        const meta = buildPaginationMeta(0, pagination.page, pagination.limit);
        return res.json({ items: [], orders: [], count: 0, ...meta, summary: { totalRevenue: 0 } });
      }
      return res.json([]);
    }

    const requestedLimit = pagination.hasPaginationParams ? pagination.limit : 100;
    const { orders, pagination: upstreamPagination, stats } = await buyerApiClient.getOrdersWithMeta({
      seller_identifiers: sellerIdentifiers,
      status: statusFilter && statusFilter !== 'all' ? statusFilter : undefined,
      search: search || undefined,
      page: pagination.page,
      limit: requestedLimit,
    });

    const mapped = orders.map(mapOrderRecord);
    const pageRevenue = mapped.reduce((sum: number, o: any) => sum + (Number(o.order_total_amount) || 0), 0);
    const totalRevenue = Number(stats?.totalRevenue ?? stats?.revenue ?? pageRevenue);

    if (pagination.hasPaginationParams) {
      const total = Number(upstreamPagination?.total ?? mapped.length);
      const meta = buildPaginationMeta(total, pagination.page, requestedLimit);
      return res.json({
        items: mapped,
        orders: mapped,
        count: meta.total,
        ...meta,
        summary: { totalRevenue },
      });
    }

    return res.json(mapped);
  } catch {
    return res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Bookings
router.get('/bookings', async (req, res) => {
  try {
    const search = cleanQueryString(req.query.search || req.query.q);
    const statusFilter = cleanQueryString(req.query.status).toLowerCase();
    const pagination = parsePagination(req.query, { defaultLimit: 25, maxLimit: 100 });
    const sellerIdentifiers = await resolveSellerIdentifiers();

    if (sellerIdentifiers.length === 0) {
      if (pagination.hasPaginationParams) {
        const meta = buildPaginationMeta(0, pagination.page, pagination.limit);
        return res.json({ items: [], bookings: [], count: 0, ...meta, summary: { totalValue: 0 } });
      }
      return res.json([]);
    }

    const requestedLimit = pagination.hasPaginationParams ? pagination.limit : 100;
    const { bookings, pagination: upstreamPagination, stats } = await buyerApiClient.getBookingsWithMeta({
      seller_identifiers: sellerIdentifiers,
      status: statusFilter && statusFilter !== 'all' ? statusFilter : undefined,
      search: search || undefined,
      page: pagination.page,
      limit: requestedLimit,
    });

    const mapped = bookings.map(mapBookingRecord);
    const pageValue = mapped.reduce((sum: number, b: any) => sum + (Number(b.service_price) || 0), 0);
    const totalValue = Number(stats?.totalValue ?? stats?.totalRevenue ?? pageValue);

    if (pagination.hasPaginationParams) {
      const total = Number(upstreamPagination?.total ?? mapped.length);
      const meta = buildPaginationMeta(total, pagination.page, requestedLimit);
      return res.json({
        items: mapped,
        bookings: mapped,
        count: meta.total,
        ...meta,
        summary: { totalValue },
      });
    }

    return res.json(mapped);
  } catch {
    return res.status(500).json({ error: 'Internal Server Error' });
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
    invalidateAdminSummaryCaches();
    res.json(worker || { delivery_id, delivery_full_name, delivery_email, delivery_phone_number, delivery_status: 'active', fullName: delivery_full_name, email: delivery_email, phone: delivery_phone_number, status: 'active' });
  } catch {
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
    invalidateAdminSummaryCaches();
    res.json(worker || { provider_id, provider_name, provider_email, provider_phone_number, provider_status: 'active', operatorId: provider_id, fullName: provider_name, email: provider_email, phone: provider_phone_number, status: 'active' });
  } catch {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// CMS Pages Management
router.get('/cms/pages', async (_req, res) => {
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
    return res.json(page);
  } catch (error) {
    console.error('[AdminRoutes] GET /cms/pages/:key failed:', error);
    return res.status(500).json({ error: 'Internal Server Error' });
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
    const pagination = parsePagination(req.query, { defaultLimit: 25, maxLimit: 100 });
    queryParams.page = String(pagination.page);
    queryParams.limit = String(pagination.limit);

    const status = cleanQueryString(req.query.status);
    if (status && status !== 'all') queryParams.status = status;

    const targetType = cleanQueryString(req.query.targetType || req.query.target_type);
    if (targetType && targetType !== 'all') queryParams.target_type = targetType;

    const search = cleanQueryString(req.query.search || req.query.q);
    if (search) queryParams.search = search;

    const data = await buyerApiClient.getReviews(queryParams);
    const mapped = (data.items || []).map(mapReviewRecord);
    const total = Number(data.pagination?.total ?? mapped.length);
    const meta = buildPaginationMeta(total, pagination.page, pagination.limit);
    const avgRating = mapped.length > 0
      ? Number((mapped.reduce((sum: number, r: any) => sum + (Number(r.review_rating) || 0), 0) / mapped.length).toFixed(1))
      : 0;

    res.json({
      reviews: mapped,
      items: mapped,
      count: meta.total,
      ...meta,
      pagination: { ...meta, ...(data.pagination || {}) },
      summary: { avgRating },
    });
  } catch {
    res.json({
      reviews: [],
      items: [],
      count: 0,
      total: 0,
      page: 1,
      limit: 25,
      totalPages: 1,
      pages: 1,
      summary: { avgRating: 0 },
    });
  }
});

router.patch('/reviews/:id/status', async (req, res) => {
  try {
    const status = cleanQueryString(req.body?.review_status || req.body?.status).toLowerCase();
    if (!status || !['published', 'hidden', 'flagged', 'deleted'].includes(status)) {
      return res.status(400).json({ error: 'Valid status is required (published, hidden, flagged, deleted).' });
    }
    const updated = await buyerApiClient.updateReviewStatus(req.params.id, status);
    if (!updated) {
      return res.status(404).json({ error: 'Review not found or moderation failed.' });
    }
    return res.json({ success: true, review: updated });
  } catch {
    return res.status(500).json({ error: 'Internal Server Error' });
  }
});

// System Analytics
router.get('/analytics', async (_req, res) => {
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
      ],
    });
  } catch {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

export default router;
