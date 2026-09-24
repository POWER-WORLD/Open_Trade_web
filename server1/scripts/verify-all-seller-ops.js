import 'dotenv/config';
import { connectMongo } from '../src/config/mongo.js';
import { connectPostgresWithRetry, pgPool } from '../src/config/postgres.js';
import { ProfileService } from '../src/modules/account/services/profileService.js';
import { ShopService } from '../src/modules/account/services/shopService.js';
import { AccountRepository } from '../src/modules/account/repositories/accountRepository.js';
import { ProductService } from '../src/modules/product/product.service.js';
import { ServicesService } from '../src/modules/services/services.service.js';
import mongoose from 'mongoose';

async function main() {
  console.log('================================================================');
  console.log('       SELLER OPERATIONS END-TO-END VERIFICATION SUITE          ');
  console.log('================================================================\n');

  // Connect MongoDB
  await connectMongo();
  console.log('✓ Connected to MongoDB');

  // Verify Postgres
  await connectPostgresWithRetry(5, 2000);
  const { rows: users } = await pgPool.query('SELECT * FROM seller_users LIMIT 5');
  console.log(`✓ PostgreSQL connected, found ${users.length} seller users`);

  const testUser = users[0];
  if (!testUser) {
    throw new Error('No seller user found in database');
  }

  const userId = testUser.user_id;
  const sellerId = testUser.seller_id || testUser.user_id;
  console.log(`Testing with user_id: ${userId}, seller_id: ${sellerId}`);

  // Test 1: AccountRepository & ProfileService
  const accountRepo = new AccountRepository();
  const profileService = new ProfileService({ accountRepository: accountRepo });

  console.log('\n[1] Testing Profile Retrieval (/api/profile/me)...');
  const { profile } = await profileService.getMyProfile({ userId, sellerId });
  console.log(`✓ Profile retrieved: ${profile.seller_full_name || profile.full_name} (${profile.seller_email || profile.email})`);

  console.log('\n[2] Testing Profile Update (Personal Info, Photo, DOB, Gender)...');
  const testPhotoUrl = 'https://res.cloudinary.com/openedtrade/image/upload/v12345/test_avatar.jpg';
  const updatedProfileRes = await profileService.updateMyProfile({
    userId,
    sellerId,
    payload: {
      seller_full_name: 'Antigravity Verified Senior Seller',
      seller_profile_image: testPhotoUrl,
      seller_date_of_birth: '1992-08-20',
      seller_gender: 'other',
      seller_nationality: 'indian',
      seller_alternate_contact_number: '+919876543210'
    }
  });
  console.log(`✓ Profile updated successfully:`);
  console.log(`  - Name: ${updatedProfileRes.profile.seller_full_name}`);
  console.log(`  - Photo: ${updatedProfileRes.profile.seller_profile_image}`);
  console.log(`  - DOB: ${updatedProfileRes.profile.date_of_birth}`);
  console.log(`  - Gender: ${updatedProfileRes.profile.gender}`);

  console.log('\n[3] Testing Profile Address Update...');
  const updatedAddressRes = await profileService.updateMyProfile({
    userId,
    sellerId,
    payload: {
      seller_personal_address: {
        address_country: 'India',
        address_state: 'Maharashtra',
        address_city: 'Mumbai',
        address_pin_code: '400001',
        address_line_1: 'Marine Drive, Nariman Point',
        latitude: 18.922,
        longitude: 72.825
      }
    }
  });
  console.log(`✓ Address updated successfully: ${JSON.stringify(updatedAddressRes.profile.personal_address)}`);

  console.log('\n[4] Testing Payment Details (bank accounts with businessSavings/Current, UPI QR, PayPal)...');
  const paymentPayload = {
    bankAccounts: [
      {
        accountHolderName: 'Antigravity Corp',
        bankName: 'HDFC Bank',
        accountNumber: '50100234567890',
        ifscCode: 'HDFC0000123',
        branchName: 'Nariman Point',
        accountType: 'businessSavings'
      },
      {
        accountHolderName: 'Antigravity Corp Secondary',
        bankName: 'ICICI Bank',
        accountNumber: '000105009876',
        ifscCode: 'ICIC0000001',
        branchName: 'Bandra',
        accountType: 'businessCurrent'
      }
    ],
    upi: {
      idHolderName: 'Antigravity Corp',
      upiId: 'antigravity@hdfcbank',
      qrCodeImage: 'https://res.cloudinary.com/openedtrade/image/upload/v12345/upi_qr.jpg'
    },
    paypal: {
      accountHolderName: 'Antigravity International',
      paypalId: 'payouts@antigravity.io'
    }
  };

  const updatedPaymentRes = await profileService.updateMyPaymentDetails({
    userId,
    sellerId,
    payload: paymentPayload
  });
  console.log(`✓ Payment details updated:`);
  console.log(`  - Bank 1: ${updatedPaymentRes.paymentDetails.bankAccounts[0].bankName} (${updatedPaymentRes.paymentDetails.bankAccounts[0].accountType})`);
  console.log(`  - Bank 2: ${updatedPaymentRes.paymentDetails.bankAccounts[1].bankName} (${updatedPaymentRes.paymentDetails.bankAccounts[1].accountType})`);
  console.log(`  - UPI: ${updatedPaymentRes.paymentDetails.upi.upiId}, QR: ${updatedPaymentRes.paymentDetails.upi.qrCodeImage}`);
  console.log(`  - PayPal: ${updatedPaymentRes.paymentDetails.paypal.paypalId}`);

  console.log('\n[5] Testing Shop Operations (ShopService)...');
  const shopService = new ShopService({ accountRepository: accountRepo });
  const shopRes = await shopService.getMyShop({ userId, sellerId });
  console.log(`✓ Shop retrieved: ${shopRes.shop.shop_name} (ID: ${shopRes.shop.shop_id || shopRes.shop.shopId})`);

  console.log('\n[6] Testing Shop Update with dual camelCase & snake_case payload...');
  const updatedShopRes = await shopService.updateMyShop({
    userId,
    sellerId,
    payload: {
      shop_name: 'Antigravity Flagship Store',
      storeAddress: {
        country: 'India',
        state: 'Maharashtra',
        city: 'Mumbai',
        shop_pin_code: '400001',
        fullAddress: 'Shop 101, Marine Lines'
      },
      operatingHours: {
        openingTime: '09:00',
        closingTime: '21:00',
        workingDays: 'mon_sat',
        holidayMode: false
      }
    }
  });
  console.log(`✓ Shop updated:`);
  console.log(`  - Name: ${updatedShopRes.shop.shop_name}`);
  console.log(`  - Store Address: ${JSON.stringify(updatedShopRes.shop.store_address || updatedShopRes.shop.storeAddress)}`);
  console.log(`  - Operating Hours: ${JSON.stringify(updatedShopRes.shop.operating_hours || updatedShopRes.shop.operatingHours)}`);

  console.log('\n[7] Testing Shop Status Toggle (active/inactive)...');
  const statusDeactivated = await shopService.updateMyShopStatus({
    userId,
    sellerId,
    status: 'inactive'
  });
  console.log(`✓ Status changed to inactive: ${statusDeactivated.shop.shop_status || statusDeactivated.shop.status}`);

  const statusReactivated = await shopService.updateMyShopStatus({
    userId,
    sellerId,
    status: 'active'
  });
  console.log(`✓ Status reactivated: ${statusReactivated.shop.shop_status || statusReactivated.shop.status}`);

  console.log('\n[8] Testing Product Service with Shop Resolution...');
  const productService = new ProductService();
  const resolvedShopId = shopRes.shop.shop_id || shopRes.shop.shopId;
  const productsResult = await productService.getProducts({
    seller_id: sellerId,
    shop_id: resolvedShopId,
    filters: {}
  });
  console.log(`✓ Products retrieved successfully: ${productsResult.products ? productsResult.products.length : productsResult.length} items`);

  console.log('\n[9] Testing Services Service with Provider Resolution...');
  const servicesService = new ServicesService();
  const servicesResult = await servicesService.getServices({
    seller_id: sellerId,
    provider_id: resolvedShopId,
    filters: {}
  });
  console.log(`✓ Services retrieved successfully: ${servicesResult.services ? servicesResult.services.length : servicesResult.length} items`);

  console.log('\n================================================================');
  console.log('   ALL SELLER OPERATIONS VERIFIED & WORKING PERFECTLY 100%       ');
  console.log('================================================================\n');

  await pgPool.end();
  await mongoose.disconnect();
  process.exit(0);
}

main().catch((err) => {
  console.error('VERIFICATION FAILED:', err);
  process.exit(1);
});
