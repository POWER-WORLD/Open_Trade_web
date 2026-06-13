import { Router } from 'express';
import mongoose from 'mongoose';
import { adminAuth } from '../middleware/auth';
import prisma from '../database/prisma';
import sellerPrisma from '../database/sellerPrisma';
import Review from '../models/Review';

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
    userId: user.userId,
    buyerId: user.buyerId,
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

function mapShopRecord(shop: any, seller: any, productsCount = 0, servicesCount = 0) {
  const sellerId = shop?.sellerId || seller?.sellerId || seller?.userId || '';

  return {
    recordType: 'shop',
    accountType: 'seller',
    userId: seller?.userId || sellerId,
    sellerId,
    sellerUserId: seller?.userId || sellerId,
    fullName: seller?.fullName || shop?.spaceName || '',
    email: seller?.email || shop?.businessEmail || '',
    phone: seller?.phone || shop?.businessPhone || shop?.customerSupportNumber || '',
    emailVerified: Boolean(seller?.emailVerified),
    phoneVerified: Boolean(seller?.phoneVerified),
    sellerName: seller?.fullName || shop?.spaceName || '',
    sellerEmail: seller?.email || shop?.businessEmail || '',
    sellerPhone: seller?.phone || shop?.businessPhone || shop?.customerSupportNumber || '',
    spaceName: shop?.spaceName || '',
    spaceType: shop?.spaceType || 'unknown',
    sellerTypeLabel: getSellerTypeLabel(shop?.spaceType),
    categories: normalizeList(shop?.categories),
    subcategories: normalizeList(shop?.subcategories),
    status: shop?.status || 'active',
    locationType: shop?.locationType || 'unknown',
    shopId: shop?.shopId || '',
    shopLogoUrl: shop?.shopLogoUrl || '',
    coverBannerImageUrl: shop?.coverBannerImageUrl || '',
    shopDescription: shop?.shopDescription || '',
    productsCount,
    servicesCount,
    createdAt: shop?.createdAt,
    updatedAt: shop?.updatedAt,
  };
}

function mapProviderRecord(shop: any, seller: any, servicesCount = 0, productsCount = 0, bookingCount = 0) {
  const sellerId = shop?.sellerId || seller?.sellerId || seller?.userId || '';

  return {
    recordType: 'provider',
    accountType: 'seller',
    userId: seller?.userId || sellerId,
    sellerId,
    sellerUserId: seller?.userId || sellerId,
    fullName: seller?.fullName || shop?.spaceName || '',
    email: seller?.email || shop?.businessEmail || '',
    phone: seller?.phone || shop?.businessPhone || shop?.customerSupportNumber || '',
    emailVerified: Boolean(seller?.emailVerified),
    phoneVerified: Boolean(seller?.phoneVerified),
    sellerName: seller?.fullName || shop?.spaceName || '',
    sellerEmail: seller?.email || shop?.businessEmail || '',
    sellerPhone: seller?.phone || shop?.businessPhone || shop?.customerSupportNumber || '',
    spaceName: shop?.spaceName || '',
    spaceType: shop?.spaceType || 'unknown',
    sellerTypeLabel: getSellerTypeLabel(shop?.spaceType),
    categories: normalizeList(shop?.categories),
    subcategories: normalizeList(shop?.subcategories),
    status: shop?.status || 'active',
    locationType: shop?.locationType || 'unknown',
    shopId: shop?.shopId || '',
    servicesCount,
    productsCount,
    bookingCount,
    shopDescription: shop?.shopDescription || '',
    createdAt: shop?.createdAt,
    updatedAt: shop?.updatedAt,
  };
}

function sortByCreatedAtDesc<T extends { createdAt?: Date | string | null }>(items: T[]) {
  return [...items].sort((left, right) => {
    const leftTime = left.createdAt ? new Date(left.createdAt).getTime() : 0;
    const rightTime = right.createdAt ? new Date(right.createdAt).getTime() : 0;
    return rightTime - leftTime;
  });
}

function getMongoDb() {
  const db = mongoose.connection.db;

  if (!db) {
    throw new Error('MongoDB connection is not available.');
  }

  return db;
}

async function fetchCollectionDocuments(collectionName: string) {
  return getMongoDb().collection(collectionName).find({}).toArray();
}

router.use(adminAuth);

// Dashboard Stats
router.get('/stats', async (req, res) => {
  try {
    const [totalBuyers, totalSellers] = await Promise.all([
      prisma.buyerUser.count(),
      sellerPrisma.sellerUser.count(),
    ]);
    const totalOrders = await prisma.order.count();
    const totalBookings = await prisma.booking.count();
    
    // Revenue would ideally be a sum, simplified for now
    const ordersRevenue = await prisma.order.aggregate({
      _sum: { totalAmount: true },
      where: { paymentStatus: 'paid' }
    });
    
    res.json({
      totalUsers: totalBuyers + totalSellers,
      totalBuyers,
      totalSellers,
      totalOrders,
      totalBookings,
      totalRevenue: ordersRevenue._sum.totalAmount || 0,
      activeDeliveryAgents: await prisma.deliveryAgent.count({ where: { status: 'active' } }),
      activeProviders: await prisma.serviceOperator.count({ where: { status: 'active' } })
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Users (All accounts)
router.get('/users', async (req, res) => {
  try {
    const [buyers, sellers, sellerShops] = await Promise.all([
      prisma.buyerUser.findMany({
        orderBy: { createdAt: 'desc' },
        take: 200,
      }),
      sellerPrisma.sellerUser.findMany({
        orderBy: { createdAt: 'desc' },
        take: 200,
      }),
      fetchCollectionDocuments('sellershops'),
    ]);

    const sellerShopsBySellerId = new Map<string, any>();

    for (const shop of sellerShops) {
      const sellerId = String(shop.sellerId || '').trim();
      if (sellerId) {
        sellerShopsBySellerId.set(sellerId, shop);
      }
    }

    const sellerRows = sellers.map((seller) => {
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
    const buyers = await prisma.buyerUser.findMany({
      orderBy: { createdAt: 'desc' },
      take: 200,
    });

    res.json({ users: buyers.map(mapBuyerUser), count: buyers.length });
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Sellers
router.get('/sellers', async (req, res) => {
  try {
    const [sellers, sellerShops] = await Promise.all([
      sellerPrisma.sellerUser.findMany({
        orderBy: { createdAt: 'desc' },
        take: 200,
      }),
      fetchCollectionDocuments('sellershops'),
    ]);

    const sellerShopsBySellerId = new Map<string, any>();

    for (const shop of sellerShops) {
      const sellerId = String(shop.sellerId || '').trim();
      if (sellerId) {
        sellerShopsBySellerId.set(sellerId, shop);
      }
    }

    const users = sortByCreatedAtDesc(
      sellers.map((seller) => {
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
    const [shopDocs, sellerUsers, productDocs, serviceDocs] = await Promise.all([
      fetchCollectionDocuments('sellershops'),
      sellerPrisma.sellerUser.findMany({
        orderBy: { createdAt: 'desc' },
        take: 200,
      }),
      fetchCollectionDocuments('products'),
      fetchCollectionDocuments('services'),
    ]);

    const sellerUsersBySellerId = new Map<string, any>();
    for (const seller of sellerUsers) {
      const sellerKey = String(seller.sellerId || seller.userId || '').trim();
      const userKey = String(seller.userId || '').trim();
      if (sellerKey) sellerUsersBySellerId.set(sellerKey, seller);
      if (userKey) sellerUsersBySellerId.set(userKey, seller);
    }

    const productCountsByShopId = new Map<string, number>();
    for (const row of productDocs) {
      if (String(row.status || 'active').toLowerCase() !== 'active') {
        continue;
      }

      const key = String(row.shopId || '').trim();
      if (key) productCountsByShopId.set(key, (productCountsByShopId.get(key) || 0) + 1);
    }

    const serviceCountsByShopId = new Map<string, number>();
    for (const row of serviceDocs) {
      if (String(row.status || 'active').toLowerCase() !== 'active') {
        continue;
      }

      const key = String(row.shopId || '').trim();
      if (key) serviceCountsByShopId.set(key, (serviceCountsByShopId.get(key) || 0) + 1);
    }

    const shopsPayload = sortByCreatedAtDesc(
      shopDocs
        .filter((shop) => ['goods', 'hybrid_seller'].includes(String(shop.spaceType || '').trim().toLowerCase()))
        .map((shop: any) => {
          const seller = sellerUsersBySellerId.get(String(shop.sellerId || '').trim()) || null;
          const sellerId = String(shop.sellerId || seller?.sellerId || seller?.userId || '').trim();
          const sellerUserId = String(seller?.userId || '').trim();
          const categories = normalizeList(shop.categories);
          const subcategories = normalizeList(shop.subcategories);
          const shopId = String(shop.shopId || '').trim();
          const logoImage = String(shop.shopLogoUrl || '').trim();
          const bannerImage = String(shop.coverBannerImageUrl || '').trim();
          const spaceName = String(shop.spaceName || '').trim() || `Shop ${shopId.slice(-6) || ''}`.trim();
          const city = String(shop?.storeAddress?.city || '').trim();
          const country = String(shop?.storeAddress?.country || '').trim();

          return {
            recordType: 'shop',
            accountType: 'seller',
            id: shopId,
            shopId,
            slug: shopId ? `shop-${shopId.toLowerCase()}` : '',
            name: spaceName,
            status: String(shop.status || 'active'),
            description: String(shop.shopDescription || `${spaceName} marketplace storefront.`),
            tagline: categories[0] ? `${categories[0]} specialist` : 'Trusted marketplace seller',
            isVerified: Boolean(seller?.emailVerified && seller?.phoneVerified),
            verificationLevel: Boolean(seller?.emailVerified && seller?.phoneVerified) ? 'Verified' : 'Basic',
            viewMode: 'shop',
            media: {
              bannerImage: bannerImage || logoImage || '',
              logoImage: logoImage || bannerImage || '',
              gallery: [logoImage || bannerImage || ''].filter(Boolean),
            },
            rating: 0,
            reviewsCount: 0,
            followersCount: 0,
            wishlistCount: 0,
            categories,
            tags: categories.map((name) => ({ name, color: 'blue' })),
            seller: {
              avatar: String(seller?.profilePhotoUrl || logoImage || '').trim(),
              name: String(seller?.fullName || spaceName || '').trim(),
              role: String(shop.spaceType || 'goods_seller').replace(/_/g, '_'),
              experienceYears: Number(shop.establishedYear || 1),
              userId: sellerUserId || sellerId,
            },
            stats: {
              productsCount: productCountsByShopId.get(shopId) || 0,
              yearsInBusiness: Number(shop.establishedYear || new Date().getFullYear()) > 0 ? Math.max(1, new Date().getFullYear() - Number(shop.establishedYear || new Date().getFullYear()) + 1) : 1,
              totalSales: `${(productCountsByShopId.get(shopId) || 0).toLocaleString()}+`,
              ordersCompleted: 0,
              responseRate: 0,
              avgResponseTimeHours: 0,
              repeatCustomerRate: 0,
            },
            business: {
              registration: sellerId,
              taxId: `TAX-${shopId.slice(-6)}`,
              type: String(shop.spaceType || 'goods'),
              established: Number(shop.establishedYear || new Date().getFullYear()),
              certifications: ['Verified Seller'],
            },
            contact: {
              address: String(shop?.storeAddress?.fullAddress || city || country || '').trim(),
              city,
              country,
              email: String(shop.businessEmail || seller?.email || 'support@openatrade.com'),
              phone: String(shop.businessPhone || shop.customerSupportNumber || seller?.phone || 'N/A'),
              hours: String(shop?.operatingHours?.summary || shop?.operatingHours?.hours || 'Mon-Sat 09:00-18:00'),
              supportChannels: ['chat', 'phone', 'email'],
            },
            delivery: {
              deliveryType: ['standard', 'express'],
              estimatedDeliveryDays: '2-5 business days',
              internationalShipping: false,
              cashOnDelivery: false,
            },
            policies: {
              returnPolicy: 'Returns accepted within 30 days for eligible items.',
              shippingPolicy: 'Shipping timelines depend on destination and product type.',
              cancellationPolicy: 'Orders can be canceled before dispatch.',
              warrantyPolicy: 'Warranty terms vary by product listing.',
            },
            badges: Boolean(seller?.emailVerified && seller?.phoneVerified) ? ['verified'] : ['active'],
            createdAt: shop.createdAt,
            updatedAt: shop.updatedAt,
            sellerUserId: sellerUserId || sellerId,
            sellerId,
            locationType: shop.locationType || 'unknown',
            shopLogoUrl: logoImage,
            coverBannerImageUrl: bannerImage,
            shopDescription: shop.shopDescription || '',
            productsCount: productCountsByShopId.get(shopId) || 0,
            servicesCount: serviceCountsByShopId.get(shopId) || 0,
          };
        })
    );

    res.json({ users: shopsPayload, count: shopsPayload.length });
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Service Providers
router.get('/providers', async (req, res) => {
  try {
    const [shopDocs, sellerUsers, serviceDocs, productDocs, bookingCounts] = await Promise.all([
      fetchCollectionDocuments('sellershops'),
      sellerPrisma.sellerUser.findMany({
        orderBy: { createdAt: 'desc' },
        take: 200,
      }),
      fetchCollectionDocuments('services'),
      fetchCollectionDocuments('products'),
      prisma.booking.groupBy({
        by: ['providerId'],
        _count: { providerId: true },
      }),
    ]);

    const sellerUsersBySellerId = new Map<string, any>();
    for (const seller of sellerUsers) {
      const sellerKey = String(seller.sellerId || seller.userId || '').trim();
      const userKey = String(seller.userId || '').trim();
      if (sellerKey) sellerUsersBySellerId.set(sellerKey, seller);
      if (userKey) sellerUsersBySellerId.set(userKey, seller);
    }

    const serviceCountsByShopId = new Map<string, number>();
    for (const row of serviceDocs) {
      if (String(row.status || 'active').toLowerCase() !== 'active') {
        continue;
      }

      const key = String(row.shopId || '').trim();
      if (key) serviceCountsByShopId.set(key, (serviceCountsByShopId.get(key) || 0) + 1);
    }

    const productCountsByShopId = new Map<string, number>();
    for (const row of productDocs) {
      if (String(row.status || 'active').toLowerCase() !== 'active') {
        continue;
      }

      const key = String(row.shopId || '').trim();
      if (key) productCountsByShopId.set(key, (productCountsByShopId.get(key) || 0) + 1);
    }

    const bookingCountsByProviderId = new Map<string, number>();
    for (const row of bookingCounts) {
      const key = String(row.providerId || '').trim();
      if (key) bookingCountsByProviderId.set(key, Number(row._count?.providerId) || 0);
    }

    const providersPayload = sortByCreatedAtDesc(
      shopDocs
        .filter((shop) => ['services', 'hybrid_seller'].includes(String(shop.spaceType || '').trim().toLowerCase()))
        .map((shop: any) => {
          const seller = sellerUsersBySellerId.get(String(shop.sellerId || '').trim()) || null;
          const sellerId = String(shop.sellerId || seller?.sellerId || seller?.userId || '').trim();
          const sellerUserId = String(seller?.userId || '').trim();
          const categories = normalizeList(shop.categories);
          const subcategories = normalizeList(shop.subcategories);
          const shopId = String(shop.shopId || '').trim();
          const logoImage = String(shop.shopLogoUrl || '').trim();
          const bannerImage = String(shop.coverBannerImageUrl || '').trim();
          const spaceName = String(shop.spaceName || '').trim() || `Provider ${shopId.slice(-6) || ''}`.trim();
          const city = String(shop?.storeAddress?.city || '').trim();
          const country = String(shop?.storeAddress?.country || '').trim();
          const providerId = sellerUserId || sellerId;

          return {
            recordType: 'provider',
            accountType: 'seller',
            id: shopId,
            shopId,
            slug: shopId ? `provider-${shopId.toLowerCase()}` : '',
            name: spaceName,
            status: String(shop.status || 'active'),
            description: String(shop.shopDescription || `${spaceName} service provider profile.`),
            tagline: categories[0] ? `${categories[0]} provider` : 'Trusted service provider',
            isVerified: Boolean(seller?.emailVerified && seller?.phoneVerified),
            verificationLevel: Boolean(seller?.emailVerified && seller?.phoneVerified) ? 'Verified' : 'Basic',
            viewMode: 'serviceProvider',
            media: {
              bannerImage: bannerImage || logoImage || '',
              logoImage: logoImage || bannerImage || '',
              gallery: [logoImage || bannerImage || ''].filter(Boolean),
            },
            rating: 0,
            reviewsCount: 0,
            followersCount: 0,
            bookingCount: bookingCountsByProviderId.get(providerId) || 0,
            categories: categories.length > 0 ? categories : ['professional_service'],
            tags: (categories.length > 0 ? categories : ['professional_service']).map((name) => ({ name, color: 'blue' })),
            provider: {
              avatar: String(seller?.profilePhotoUrl || logoImage || '').trim(),
              name: String(seller?.fullName || spaceName || '').trim(),
              role: String(shop.spaceType || 'service_provider').replace(/_/g, '_'),
              experienceYears: Number(shop.establishedYear || 1),
              userId: providerId,
            },
            stats: {
              servicesCount: serviceCountsByShopId.get(shopId) || 0,
              yearsOfExperience: Number(shop.establishedYear || new Date().getFullYear()),
              jobsCompleted: 0,
              responseRate: 0,
              avgResponseTimeHours: 0,
            },
            pricing: {
              pricingType: 'hourly',
              currency: 'USD',
            },
            serviceAreas: [city, country, 'remote'].filter((value) => value.length > 0),
            business: {
              registration: sellerId,
              taxId: `TAX-${shopId.slice(-6)}`,
              type: String(shop.spaceType || 'services'),
              established: Number(shop.establishedYear || new Date().getFullYear()),
              certifications: ['Verified Provider'],
            },
            contact: {
              address: String(shop?.storeAddress?.fullAddress || city || country || '').trim(),
              city,
              country,
              email: String(shop.businessEmail || seller?.email || 'support@openatrade.com'),
              phone: String(shop.businessPhone || shop.customerSupportNumber || seller?.phone || 'N/A'),
              supportChannels: ['chat', 'phone', 'email'],
            },
            availability: {
              workingDays: Object.keys(shop.operatingHours || {}).length > 0 ? Object.keys(shop.operatingHours || {}) : ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'],
              workingHours: String(shop?.operatingHours?.summary || shop?.operatingHours?.hours || 'Mon-Sat 09:00-18:00'),
              emergencyAvailable: false,
            },
            policies: {
              cancellationPolicy: 'Free cancellation up to 24h before service window.',
              reschedulePolicy: 'One free reschedule request per booking.',
              serviceGuarantee: 'Quality assurance with service revisit if needed.',
            },
            social: {
              website: `https://openatrade.com/provider/${shopId.toLowerCase()}`,
            },
            badges: Boolean(seller?.emailVerified && seller?.phoneVerified) ? ['verified'] : ['active'],
            createdAt: shop.createdAt,
            updatedAt: shop.updatedAt,
            sellerUserId: sellerUserId || sellerId,
            sellerId,
            locationType: shop.locationType || 'unknown',
            shopLogoUrl: logoImage,
            coverBannerImageUrl: bannerImage,
            shopDescription: shop.shopDescription || '',
            productsCount: productCountsByShopId.get(shopId) || 0,
          };
        })
    );

    res.json({ users: providersPayload, count: providersPayload.length });
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Products
router.get('/products', async (req, res) => {
  try {
    const products = await fetchCollectionDocuments('products');
    res.json(sortByCreatedAtDesc(products as Array<{ createdAt?: Date | string | null }>));
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Services
router.get('/services', async (req, res) => {
  try {
    const services = await fetchCollectionDocuments('services');
    res.json(sortByCreatedAtDesc(services as Array<{ createdAt?: Date | string | null }>));
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Orders
router.get('/orders', async (req, res) => {
  try {
    const orders = await prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50
    });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Bookings
router.get('/bookings', async (req, res) => {
  try {
    const bookings = await prisma.booking.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50
    });
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Create Delivery Agent
router.post('/create-delivery-agent', async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;
    const agent = await prisma.deliveryAgent.create({
      data: {
        agentId: `DA-${Date.now()}`,
        name,
        email,
        phone,
        passwordHash: password // In real world, hash this
      }
    });
    res.json(agent);
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Create Operator
router.post('/create-operator', async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;
    const operator = await prisma.serviceOperator.create({
      data: {
        operatorId: `OP-${Date.now()}`,
        name,
        email,
        phone,
        passwordHash: password // In real world, hash this
      }
    });
    res.json(operator);
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

export default router;
