import { Router } from 'express';
import { adminAuth } from '../middleware/auth';
import prisma from '../database/prisma';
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
  return {
    recordType: 'buyer',
    accountType: 'buyer',
    userId: user.userId || user.buyerId,
    buyerId: user.buyerId || user.userId,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    emailVerified: Boolean(user.emailVerified),
    phoneVerified: Boolean(user.phoneVerified),
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function mapSellerUser(user: any, shop: any) {
  const sellerId = shop?.sellerId || user.sellerId || user.userId;
  const categories = normalizeList(shop?.categories);
  const subcategories = normalizeList(shop?.subcategories);

  return {
    recordType: 'seller',
    accountType: 'seller',
    userId: user.userId,
    sellerId,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    emailVerified: Boolean(user.emailVerified),
    phoneVerified: Boolean(user.phoneVerified),
    spaceName: shop?.spaceName || '',
    spaceType: shop?.spaceType || 'unknown',
    sellerTypeLabel: getSellerTypeLabel(shop?.spaceType),
    categories,
    subcategories,
    shopStatus: shop?.status || 'active',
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
    const [buyerStats, sellerData, workforceStats] = await Promise.all([
      buyerApiClient.getStats(),
      sellerApiClient.getSellers(),
      workforceApiClient.getStats(),
    ]);

    const totalBuyers = buyerStats.totalBuyers || 0;
    const totalSellers = sellerData.sellers?.length || 0;

    res.json({
      totalUsers: totalBuyers + totalSellers,
      totalBuyers,
      totalSellers,
      totalOrders: buyerStats.totalOrders || 0,
      totalBookings: buyerStats.totalBookings || 0,
      totalRevenue: buyerStats.totalRevenue || 0,
      activeDeliveryAgents: workforceStats.activeDeliveryAgents || 0,
      activeProviders: workforceStats.activeServiceOperators || 0,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Users (All accounts)
router.get('/users', async (req, res) => {
  try {
    const [buyers, sellerData] = await Promise.all([
      buyerApiClient.getBuyers(),
      sellerApiClient.getSellers(),
    ]);

    const sellers = sellerData.sellers || [];
    const sellerShops = sellerData.shops || [];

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

    const users = sortByCreatedAtDesc([
      ...buyers.map(mapBuyerUser),
      ...sellerRows,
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
    const products = await sellerApiClient.getProducts();
    res.json(sortByCreatedAtDesc(products as Array<{ createdAt?: Date | string | null }>));
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Services
router.get('/services', async (req, res) => {
  try {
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
    const worker = await workforceApiClient.updateWorker('delivery', `DA-${Date.now()}`, {
      fullName: name,
      email,
      phone,
      passwordHash: password,
      status: 'active',
    });
    res.json(worker || { agentId: `DA-${Date.now()}`, name, email, phone, status: 'active' });
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Create Operator
router.post('/create-operator', async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;
    const worker = await workforceApiClient.updateWorker('service', `OP-${Date.now()}`, {
      fullName: name,
      email,
      phone,
      passwordHash: password,
      status: 'active',
    });
    res.json(worker || { operatorId: `OP-${Date.now()}`, name, email, phone, status: 'active' });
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

export default router;

