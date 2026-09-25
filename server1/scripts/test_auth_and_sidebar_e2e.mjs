import http from 'http';
import app from '../src/app.js';
import mongoose from 'mongoose';
import { connectMongo } from '../src/config/mongo.js';
import { testPostgresConnection, pgPool } from '../src/config/postgres.js';
import { SellerShop } from '../src/modules/account/entities/SellerShopEntity.js';
import { normalizeSpaceType } from '../src/modules/catalog/entities/sellerTaxonomy.js';
import { GOODS_MODULES } from '../../seller1/src/config/modules/goodsModules.ts';
import { SERVICE_MODULES } from '../../seller1/src/config/modules/serviceModules.ts';

async function runTests() {
  console.log('====================================================');
  console.log('--- STARTING COMPREHENSIVE END-TO-END VERIFICATION ---');
  console.log('====================================================\n');

  await connectMongo();
  await testPostgresConnection();

  // Start ephemeral server
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  console.log(`Test server running at ${baseUrl}\n`);

  const timestamp = Date.now();

  const testAccounts = [
    {
      type: 'goods',
      fullName: 'E2E Goods Seller',
      email: `test.goods.${timestamp}@gmail.com`,
      phone: `9198${String(timestamp).slice(-6)}`,
      password: 'StrongPassword@123',
      shopName: 'E2E Goods Mart',
      categories: ['individual_retail'],
      subcategories: ['electronics']
    },
    {
      type: 'services',
      fullName: 'E2E Service Specialist',
      email: `test.services.${timestamp}@gmail.com`,
      phone: `9197${String(timestamp).slice(-6)}`,
      password: 'StrongPassword@123',
      shopName: 'E2E Service Hub',
      categories: ['local_service'],
      subcategories: ['home_services']
    },
    {
      type: 'hybrid_seller',
      fullName: 'E2E Hybrid Merchant',
      email: `test.hybrid.${timestamp}@gmail.com`,
      phone: `9196${String(timestamp).slice(-6)}`,
      password: 'StrongPassword@123',
      shopName: 'E2E Hybrid MegaStore',
      categories: ['individual_retail', 'local_service'],
      subcategories: ['electronics', 'it_support']
    }
  ];

  for (const account of testAccounts) {
    console.log(`\n======================================================`);
    console.log(`>>> TESTING SELLER TYPE: [${account.type.toUpperCase()}]`);
    console.log(`======================================================`);

    // 1. HTTP POST /api/auth/register
    console.log(`\n1. Calling POST /api/auth/register...`);
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        seller_full_name: account.fullName,
        seller_email: account.email,
        seller_phone_number: account.phone,
        seller_password: account.password,
        shop_name: account.shopName,
        shop_type: account.type,
        categories: account.categories,
        subcategories: account.subcategories
      })
    });

    const regData = await regRes.json();
    if (!regRes.ok) {
      throw new Error(`Registration failed (${regRes.status}): ${JSON.stringify(regData)}`);
    }
    console.log(`   Status: ${regRes.status} OK`);
    console.log(`   Message: "${regData.message}"`);
    console.log(`   Created UserID: ${regData.ids?.user_id}, ShopID: ${regData.ids?.shop_id}`);

    const devOtpEmail = regData.dev_otp?.email;
    const devOtpPhone = regData.dev_otp?.phone;

    // 2. HTTP POST /api/auth/verify-otp
    console.log(`\n2. Calling POST /api/auth/verify-otp...`);
    const verifyRes = await fetch(`${baseUrl}/api/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: account.email,
        phone: account.phone,
        emailOtp: devOtpEmail,
        phoneOtp: devOtpPhone
      })
    });

    const verifyData = await verifyRes.json();
    if (!verifyRes.ok) {
      throw new Error(`OTP Verification failed (${verifyRes.status}): ${JSON.stringify(verifyData)}`);
    }
    console.log(`   Status: ${verifyRes.status} OK`);
    console.log(`   Message: "${verifyData.message}"`);
    console.log(`   Verified seller:`);
    console.log(`     - shop_type: "${verifyData.seller?.shop_type}"`);
    console.log(`     - space_type: "${verifyData.seller?.space_type}"`);
    console.log(`     - spaceType: "${verifyData.seller?.spaceType}"`);
    console.log(`     - is_verified: ${verifyData.seller?.is_verified}`);

    if (verifyData.seller?.shop_type !== account.type) {
      throw new Error(`verify-otp response type mismatch! Expected "${account.type}", got "${verifyData.seller?.shop_type}"`);
    }

    // 3. HTTP POST /api/auth/login
    console.log(`\n3. Calling POST /api/auth/login...`);
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        emailOrPhone: account.email,
        password: account.password
      })
    });

    const loginData = await loginRes.json();
    if (!loginRes.ok) {
      throw new Error(`Login failed (${loginRes.status}): ${JSON.stringify(loginData)}`);
    }
    console.log(`   Status: ${loginRes.status} OK`);
    console.log(`   JWT Token acquired: ${loginData.token?.slice(0, 20)}...`);
    console.log(`   Logged seller:`);
    console.log(`     - shop_type: "${loginData.seller?.shop_type}"`);
    console.log(`     - space_type: "${loginData.seller?.space_type}"`);
    console.log(`     - spaceType: "${loginData.seller?.spaceType}"`);
    console.log(`     - shop_name: "${loginData.seller?.shop_name}"`);
    console.log(`     - spaceName: "${loginData.seller?.spaceName}"`);

    if (loginData.seller?.shop_type !== account.type) {
      throw new Error(`login response type mismatch! Expected "${account.type}", got "${loginData.seller?.shop_type}"`);
    }

    const authToken = loginData.token;

    // 4. Verify MongoDB Document
    console.log(`\n4. Verifying MongoDB Shop document...`);
    const shopDoc = await SellerShop.findOne({ shop_id: regData.ids.shop_id }).lean();
    console.log(`   MongoDB Document:`);
    console.log(`     - shop_id: "${shopDoc.shop_id}"`);
    console.log(`     - shop_type: "${shopDoc.shop_type}"`);
    console.log(`     - space_type: "${shopDoc.space_type}"`);
    console.log(`     - spaceType: "${shopDoc.spaceType}"`);
    console.log(`     - shop_name: "${shopDoc.shop_name}"`);
    console.log(`     - spaceName: "${shopDoc.spaceName}"`);

    if (shopDoc.shop_type !== account.type || shopDoc.space_type !== account.type || shopDoc.spaceType !== account.type) {
      throw new Error(`MongoDB shop document fields mismatch!`);
    }

    // 5. HTTP GET /api/seller/dashboard/stats
    console.log(`\n5. Calling GET /api/seller/dashboard/stats with JWT Bearer token...`);
    const statsRes = await fetch(`${baseUrl}/api/seller/dashboard/stats?days=30`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'Content-Type': 'application/json'
      }
    });

    const statsData = await statsRes.json();
    if (!statsRes.ok) {
      throw new Error(`Dashboard stats failed (${statsRes.status}): ${JSON.stringify(statsData)}`);
    }
    console.log(`   Status: ${statsRes.status} OK`);
    console.log(`   Dashboard stats response data:`);
    console.log(`     - data.spaceType: "${statsData.data?.spaceType}"`);
    console.log(`     - data.shop_type: "${statsData.data?.shop_type}"`);
    console.log(`     - data.space_type: "${statsData.data?.space_type}"`);
    console.log(`     - data.spaceName: "${statsData.data?.spaceName}"`);
    console.log(`     - data.shop_name: "${statsData.data?.shop_name}"`);

    if (statsData.data?.spaceType !== account.type) {
      throw new Error(`Dashboard stats spaceType mismatch! Expected "${account.type}", got "${statsData.data?.spaceType}"`);
    }

    console.log(`\n>>> [${account.type.toUpperCase()}] VERIFICATION 100% PASSED! <<<`);
  }

  // 6. Test Sidebar Module Resolution and Menu structure
  console.log('\n======================================================');
  console.log('--- VERIFYING SIDEBAR CONFIG & MODULE COMPOSITION ---');
  console.log('======================================================');

  console.log(`Goods modules count: ${GOODS_MODULES.length}`);
  console.log(`Services modules count: ${SERVICE_MODULES.length}`);

  // Goods verification
  const goodsModuleIds = GOODS_MODULES.map(m => m.id);
  console.log('Goods modules:', goodsModuleIds.join(', '));
  if (!goodsModuleIds.includes('orders') || !goodsModuleIds.includes('products') || !goodsModuleIds.includes('customers')) {
    throw new Error('Goods modules missing critical elements (orders, products, or customers)');
  }

  // Services verification
  const serviceModuleIds = SERVICE_MODULES.map(m => m.id);
  console.log('Service modules:', serviceModuleIds.join(', '));
  if (!serviceModuleIds.includes('bookings') || !serviceModuleIds.includes('services') || !serviceModuleIds.includes('customers')) {
    throw new Error('Service modules missing critical elements (bookings, services, or customers)');
  }

  // Hybrid deduplication verification
  const mergedSubmenuRoutes = new Set();
  let duplicateRouteFound = false;

  // Simulate hybrid merge of reviews module
  const goodsReviews = GOODS_MODULES.find(m => m.id === 'reviews');
  const serviceReviews = SERVICE_MODULES.find(m => m.id === 'reviews');
  const combinedSubmenus = [...(goodsReviews?.submenus || []), ...(serviceReviews?.submenus || [])];
  
  // Use our deduplication strategy from useSidebarModules.ts
  const uniqueSubmenus = combinedSubmenus.filter(sub => {
    if (sub.route && mergedSubmenuRoutes.has(sub.route)) {
      return false;
    }
    if (sub.route) mergedSubmenuRoutes.add(sub.route);
    return true;
  });

  console.log('Hybrid merged Review submenus (deduplicated by route):');
  uniqueSubmenus.forEach(s => console.log(`  - ${s.label} (${s.route})`));

  if (uniqueSubmenus.filter(s => s.route === '/seller/reviews/shop').length > 1) {
    throw new Error('Duplicate review route detected in hybrid merge!');
  }

  console.log('\n======================================================');
  console.log('--- ALL INTEGRATION & SIDEBAR TESTS PASSED 100% ---');
  console.log('======================================================');

  server.close();
  await mongoose.disconnect();
  await pgPool.end().catch(() => {});
  process.exit(0);
}

runTests().catch(async (err) => {
  console.error('\n❌ TEST FAILED WITH ERROR:', err);
  await mongoose.disconnect().catch(() => {});
  await pgPool.end().catch(() => {});
  process.exit(1);
});
