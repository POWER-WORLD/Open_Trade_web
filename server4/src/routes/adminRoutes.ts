import { Router } from 'express';
import { adminAuth } from '../middleware/auth';
import prisma from '../database/prisma';
import { getSellerDb, getWorkforceDb } from '../database/mongodb';
import { sellerApiClient, buyerApiClient, workforceApiClient } from '../services/serviceClients';

const router = Router();

const SELLER_TYPE_LABELS: Record<string, string> = {
  goods: 'Goods Seller',
  services: 'Service Seller',
  hybrid_seller: 'Hybrid Seller',
};

function normalizeList(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.map((item) => String(item || '').trim()).filter(Boolean);
}

function getSellerTypeLabel(spaceType?: string | null) {
  if (!spaceType) {
    return 'Seller';
  }

  return SELLER_TYPE_LABELS[String(spaceType)] || String(spaceType).replace(/_/g, ' ');
}

function mapBuyerUser(user: any) {
  const buyerId = user.buyer_id || user.buyerId || user.userId;
  const fullName = user.buyer_full_name || user.fullName;
  const email = user.buyer_email || user.email;
  const phone = user.buyer_phone_number || user.phone;

  return {
    // Canonical fields (SSOT)
    buyer_id: buyerId,
    buyer_full_name: fullName,
    buyer_email: email,
    buyer_phone_number: phone,
    buyer_email_verified: Boolean(user.buyer_email_verified ?? user.emailVerified),
    buyer_phone_verified: Boolean(user.buyer_phone_verified ?? user.phoneVerified),
    buyer_created_at: user.buyer_created_at || user.createdAt,
    buyer_updated_at: user.buyer_updated_at || user.updatedAt,

    recordType: 'buyer',
    accountType: 'buyer',
    userId: buyerId,
    buyerId: buyerId,
    fullName: fullName,
    email: email,
    phone: phone,
    emailVerified: Boolean(user.emailVerified),
    phoneVerified: Boolean(user.phoneVerified),
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function mapSellerUser(user: any, shop: any) {
  const sellerId = shop?.seller_id || shop?.sellerId || user.seller_id || user.sellerId || user.userId;
  const fullName = user.seller_full_name || user.fullName;
  const email = user.seller_email || user.email;
  const phone = user.seller_phone_number || user.phone;
  const shopName = shop?.shop_name || shop?.spaceName || '';
  const shopStatus = shop?.shop_status || shop?.status || 'active';
  const categories = normalizeList(shop?.categories);
  const subcategories = normalizeList(shop?.subcategories);

  return {
    // Canonical fields (SSOT)
    seller_id: sellerId,
    seller_full_name: fullName,
    seller_email: email,
    seller_phone_number: phone,
    shop_id: shop?.shop_id || shop?.shopId || '',
    shop_name: shopName,
    shop_status: shopStatus,
    seller_created_at: user.seller_created_at || user.createdAt,
    seller_updated_at: user.seller_updated_at || user.updatedAt,

    recordType: 'seller',
    accountType: 'seller',
    userId: user.userId || sellerId,
    sellerId,
    fullName: fullName,
    email: email,
    phone: phone,
    emailVerified: Boolean(user.emailVerified),
    phoneVerified: Boolean(user.phoneVerified),
    spaceName: shopName,
    spaceType: shop?.spaceType || 'unknown',
    sellerTypeLabel: getSellerTypeLabel(shop?.spaceType),
    categories,
    subcategories,
    shopStatus: shopStatus,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function sortByCreatedAtDesc<T extends { createdAt?: Date | string | null }>(items: T[]) {
  return [...items].sort((left, right) => {
    const leftTime = left.createdAt ? new Date(left.createdAt).getTime() : 0;
    const rightTime = right.createdAt ? new Date(right.createdAt).getTime() : 0;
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
  return {
    recordType: 'delivery',
    accountType: 'delivery_agent',
    userId: worker.employeeId || worker._id,
    buyerId: worker.employeeId || worker._id,
    sellerId: worker.employeeId || worker._id,
    fullName: worker.fullName || worker.name || 'Delivery Agent',
    email: worker.email || '',
    phone: worker.phone || '',
    emailVerified: true,
    phoneVerified: true,
    spaceType: 'delivery_agent',
    sellerTypeLabel: 'Delivery Agent',
    createdAt: worker.accountActivatedAt || worker.createdAt,
    updatedAt: worker.updatedAt,
  };
}

function mapServiceUser(worker: any) {
  return {
    recordType: 'service',
    accountType: 'service_executor',
    userId: worker.employeeId || worker._id,
    buyerId: worker.employeeId || worker._id,
    sellerId: worker.employeeId || worker._id,
    fullName: worker.fullName || worker.name || 'Service Executor',
    email: worker.email || '',
    phone: worker.phone || '',
    emailVerified: true,
    phoneVerified: true,
    spaceType: 'service_executor',
    sellerTypeLabel: 'Service Executor',
    createdAt: worker.accountActivatedAt || worker.createdAt,
    updatedAt: worker.updatedAt,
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

    const sellers = sellerData.sellers || [];
    const sellerShops = sellerData.shops || [];

    const deliveryWorkers = Array.isArray(workforceData?.deliveryWorkers) ? workforceData.deliveryWorkers : [];
    const serviceWorkers = Array.isArray(workforceData?.serviceWorkers) ? workforceData.serviceWorkers : [];

    const sellerShopsBySellerId = new Map<string, any>();
    for (const shop of sellerShops) {
      const sellerId = String(shop.sellerId || '').trim();
      if (sellerId) {
        sellerShopsBySellerId.set(sellerId, shop);
      }
    }

    const sellerRows = sellers.map((seller: any) => {
      const sellerId = String(seller.sellerId || seller.userId || '').trim();
      const shop = sellerShopsBySellerId.get(sellerId) || sellerShopsBySellerId.get(String(seller.userId || '').trim()) || null;
      return mapSellerUser(seller, shop);
    });

    const deliveryRows = deliveryWorkers.map(mapDeliveryUser);
    const serviceRows = serviceWorkers.map(mapServiceUser);

    const users = sortByCreatedAtDesc([
      ...buyers.map(mapBuyerUser),
      ...sellerRows,
      ...deliveryRows,
      ...serviceRows,
    ]);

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
    const sellers = sellerData.sellers || [];
    const sellerShops = sellerData.shops || [];

    const sellerShopsBySellerId = new Map<string, any>();
    for (const shop of sellerShops) {
      const sellerId = String(shop.sellerId || '').trim();
      if (sellerId) {
        sellerShopsBySellerId.set(sellerId, shop);
      }
    }

    const users = sortByCreatedAtDesc(
      sellers.map((seller: any) => {
        const sellerId = String(seller.sellerId || seller.userId || '').trim();
        const shop = sellerShopsBySellerId.get(sellerId) || sellerShopsBySellerId.get(String(seller.userId || '').trim()) || null;
        return mapSellerUser(seller, shop);
      })
    );

    res.json({ users, count: users.length });
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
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
          return res.json({ users: shops, count: shops.length });
        }
      } catch {}
    }
    const shopData = await sellerApiClient.getShops();
    const shopDocs = shopData.shops || [];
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
          spaceType: { $in: ['service', 'services', 'hybrid', 'hybrid_seller'] }
        }).toArray();
        if (shops && shops.length > 0) {
          return res.json({ users: shops, count: shops.length });
        }
      } catch {}
    }
    const shopData = await sellerApiClient.getShops();
    const shopDocs = shopData.shops || [];
    const providersPayload = shopDocs.filter((shop: any) =>
      ['services', 'hybrid_seller'].includes(String(shop.spaceType || '').trim().toLowerCase())
    );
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
          return res.json(sortByCreatedAtDesc(prods as any));
        }
      } catch {}
    }
    const products = await sellerApiClient.getProducts();
    res.json(sortByCreatedAtDesc(products as Array<{ createdAt?: Date | string | null }>));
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
          return res.json(sortByCreatedAtDesc(servs as any));
        }
      } catch {}
    }
    const services = await sellerApiClient.getServices();
    res.json(sortByCreatedAtDesc(services as Array<{ createdAt?: Date | string | null }>));
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Orders
router.get('/orders', async (req, res) => {
  try {
    const orders = await buyerApiClient.getOrders();
    res.json(orders);
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Bookings
router.get('/bookings', async (req, res) => {
  try {
    const bookings = await buyerApiClient.getBookings();
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Create Delivery Agent
router.post('/create-delivery-agent', async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;
    const deliveryId = `DA-${Date.now()}`;
    const worker = await workforceApiClient.updateWorker('delivery', deliveryId, {
      delivery_id: deliveryId,
      delivery_full_name: name,
      delivery_email: email,
      delivery_phone_number: phone,
      delivery_status: 'active',
      fullName: name,
      email,
      phone,
      passwordHash: password,
      status: 'active',
    });
    res.json(worker || { delivery_id: deliveryId, agentId: deliveryId, name, email, phone, status: 'active' });
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Create Operator
router.post('/create-operator', async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;
    const providerId = `OP-${Date.now()}`;
    const worker = await workforceApiClient.updateWorker('service', providerId, {
      provider_id: providerId,
      provider_name: name,
      provider_email: email,
      provider_phone_number: phone,
      provider_status: 'active',
      fullName: name,
      email,
      phone,
      passwordHash: password,
      status: 'active',
    });
    res.json(worker || { provider_id: providerId, operatorId: providerId, name, email, phone, status: 'active' });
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
    console.error(error);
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
    console.error(error);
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
    console.error(error);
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
    res.json({ reviews: data.items || [], count: data.pagination?.total || 0, pagination: data.pagination });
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

