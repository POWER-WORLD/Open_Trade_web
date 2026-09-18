import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

export const CANONICAL_DICTIONARY = {
  seller: [
    'seller_id',
    'seller_full_name',
    'seller_email',
    'seller_phone_number',
    'seller_password_hash',
    'seller_profile_image',
    'seller_verification_status',
    'seller_account_status',
    'seller_date_of_birth',
    'seller_gender',
    'seller_nationality',
    'seller_alternate_contact_number',
    'seller_short_bio',
    'seller_social_media_links',
    'seller_personal_address',
    'seller_created_at',
    'seller_updated_at'
  ],
  buyer: [
    'buyer_id',
    'buyer_full_name',
    'buyer_email',
    'buyer_phone_number',
    'buyer_profile_image',
    'buyer_password_hash',
    'buyer_email_verified',
    'buyer_phone_verified',
    'buyer_account_status',
    'buyer_created_at',
    'buyer_updated_at'
  ],
  delivery: [
    'delivery_id',
    'delivery_full_name',
    'delivery_email',
    'delivery_phone_number',
    'delivery_password_hash',
    'delivery_profile_image',
    'delivery_vehicle_type',
    'delivery_vehicle_number',
    'delivery_status',
    'delivery_is_available',
    'delivery_latitude',
    'delivery_longitude',
    'delivery_rating',
    'delivery_verification_status',
    'delivery_created_at',
    'delivery_updated_at'
  ],
  admin: [
    'admin_id',
    'admin_full_name',
    'admin_email',
    'admin_phone_number',
    'admin_password_hash',
    'admin_role',
    'admin_permissions',
    'admin_status',
    'admin_last_login_at',
    'admin_created_at',
    'admin_updated_at'
  ],
  shop: [
    'shop_id',
    'shop_name',
    'shop_slug',
    'shop_logo_url',
    'shop_banner_url',
    'shop_description',
    'shop_address',
    'shop_city',
    'shop_state',
    'shop_country',
    'shop_pin_code',
    'shop_email',
    'shop_phone_number',
    'shop_status',
    'shop_visibility',
    'shop_operating_hours',
    'shop_holiday_mode',
    'shop_created_at',
    'shop_updated_at'
  ],
  product: [
    'product_id',
    'product_name',
    'product_slug',
    'product_description',
    'product_price',
    'product_discount_price',
    'product_category_id',
    'product_subcategory_id',
    'product_brand_id',
    'product_images',
    'product_stock_quantity',
    'product_status',
    'product_visibility',
    'product_created_at',
    'product_updated_at'
  ],
  service: [
    'service_id',
    'service_name',
    'service_slug',
    'service_description',
    'service_price',
    'service_category_id',
    'service_subcategory_id',
    'service_images',
    'service_duration_minutes',
    'service_status',
    'service_visibility',
    'service_created_at',
    'service_updated_at'
  ],
  provider: [
    'provider_id',
    'provider_name',
    'provider_email',
    'provider_phone_number',
    'provider_logo_url',
    'provider_banner_url',
    'provider_description',
    'provider_experience',
    'provider_rating',
    'provider_status',
    'provider_specializations',
    'provider_is_available',
    'provider_created_at',
    'provider_updated_at'
  ],
  order: [
    'order_id',
    'order_status',
    'order_total_amount',
    'order_payment_status',
    'order_payment_method',
    'order_shipping_status',
    'order_shipping_address',
    'order_created_at',
    'order_updated_at'
  ],
  order_item: [
    'order_item_id',
    'order_item_name',
    'order_item_quantity',
    'order_item_price',
    'order_item_total_amount',
    'order_item_thumbnail',
    'order_item_currency'
  ],
  payment: [
    'payment_id',
    'payment_method',
    'payment_amount',
    'payment_currency',
    'payment_status',
    'payment_transaction_id',
    'payment_created_at',
    'payment_updated_at'
  ],
  inventory: [
    'inventory_id',
    'inventory_quantity',
    'inventory_available_quantity',
    'inventory_reserved_quantity',
    'inventory_reorder_level',
    'inventory_created_at',
    'inventory_updated_at'
  ],
  review: [
    'review_id',
    'review_rating',
    'review_title',
    'review_description',
    'review_images',
    'review_status',
    'review_created_at',
    'review_updated_at'
  ],
  address: [
    'address_id',
    'address_recipient_name',
    'address_phone_number',
    'address_line_1',
    'address_line_2',
    'address_city',
    'address_state',
    'address_country',
    'address_pin_code',
    'address_is_default'
  ],
  coupon: [
    'coupon_id',
    'coupon_code',
    'coupon_description',
    'coupon_discount_type',
    'coupon_discount_value',
    'coupon_min_order_amount',
    'coupon_max_discount_amount',
    'coupon_usage_limit',
    'coupon_used_count',
    'coupon_valid_from',
    'coupon_valid_until',
    'coupon_status'
  ],
  notification: [
    'notification_id',
    'notification_recipient_id',
    'notification_type',
    'notification_title',
    'notification_content',
    'notification_severity',
    'notification_is_read',
    'notification_metadata',
    'notification_created_at'
  ],
  message: [
    'message_id',
    'message_conversation_id',
    'message_sender_id',
    'message_receiver_id',
    'message_content',
    'message_type',
    'message_media',
    'message_is_read',
    'message_created_at'
  ],
  wallet: [
    'wallet_id',
    'wallet_owner_id',
    'wallet_balance',
    'wallet_currency',
    'wallet_pending_balance',
    'wallet_status',
    'wallet_created_at',
    'wallet_updated_at'
  ]
};

export const DEPRECATED_LEGACY_MAP = {
  // Delivery legacy
  agent_id: 'delivery_id',
  agentId: 'delivery_id',
  rider_id: 'delivery_id',
  riderId: 'delivery_id',
  deliveryBoyId: 'delivery_id',
  vehicleType: 'delivery_vehicle_type',
  vehicleNumber: 'delivery_vehicle_number',
  currentLatitude: 'delivery_latitude',
  currentLongitude: 'delivery_longitude',
  current_latitude: 'delivery_latitude',
  current_longitude: 'delivery_longitude',
  isAvailable: 'delivery_is_available',

  // Shop legacy
  spaceName: 'shop_name',
  shopLogoUrl: 'shop_logo_url',
  coverBannerImageUrl: 'shop_banner_url',
  shopDescription: 'shop_description',
  pincode: 'shop_pin_code / address_pin_code',
  postalCode: 'shop_pin_code / address_pin_code',

  // Inventory legacy
  available_stock: 'inventory_available_quantity',
  availableStock: 'inventory_available_quantity',
  reserved_stock: 'inventory_reserved_quantity',
  reservedStock: 'inventory_reserved_quantity',
  reorder_level: 'inventory_reorder_level',

  // Address legacy
  address_line: 'address_line_1',
  addressLine: 'address_line_1',

  // Coupon legacy
  discountType: 'coupon_discount_type',
  discountValue: 'coupon_discount_value',
  minOrderAmount: 'coupon_min_order_amount',
  maxDiscountAmount: 'coupon_max_discount_amount',
  usageLimit: 'coupon_usage_limit',
  usedCount: 'coupon_used_count'
};

const PLATFORMS = [
  { id: 'seller1-fe', name: 'Seller Frontend (seller1)', path: path.join(ROOT_DIR, 'seller1', 'src') },
  { id: 'server1-be', name: 'Seller Backend (server1)', path: path.join(ROOT_DIR, 'server1', 'src') },
  { id: 'buyer2-fe', name: 'Buyer Frontend (buyer2)', path: path.join(ROOT_DIR, 'buyer2', 'src') },
  { id: 'server2-be', name: 'Buyer Backend (server2)', path: path.join(ROOT_DIR, 'server2', 'src') },
  { id: 'deliver3-fe', name: 'Delivery Frontend (deliver3)', path: path.join(ROOT_DIR, 'deliver3', 'src') },
  { id: 'server3-be', name: 'Delivery Backend (server3)', path: path.join(ROOT_DIR, 'server3', 'src') },
  { id: 'admin-fe', name: 'Admin Frontend (admin)', path: path.join(ROOT_DIR, 'admin', 'src') },
  { id: 'server4-be', name: 'Admin Backend (server4)', path: path.join(ROOT_DIR, 'server4', 'src') }
];

function collectFiles(dir, fileList = []) {
  if (!fs.existsSync(dir)) return fileList;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!['node_modules', '.next', 'dist', 'coverage', '.git', '_deprecated'].includes(entry.name)) {
        collectFiles(fullPath, fileList);
      }
    } else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) {
      fileList.push(fullPath);
    }
  }
  return fileList;
}

export async function runEnterpriseAudit() {
  console.log('================================================================================');
  console.log('       OPENTRADE MASTER ENTERPRISE GLOBAL NAMING STANDARDIZATION AUDIT          ');
  console.log('       Scanning all 8 platforms (Seller1, Buyer2, Delivery3, Admin4)            ');
  console.log('================================================================================\n');

  const report = {
    totalFilesScanned: 0,
    platformMetrics: {},
    canonicalOccurrences: {},
    deprecatedOccurrences: {},
    totalCanonicalUsages: 0,
    totalDeprecatedUsages: 0
  };

  // Initialize canonical counts
  for (const domain of Object.keys(CANONICAL_DICTIONARY)) {
    for (const field of CANONICAL_DICTIONARY[domain]) {
      report.canonicalOccurrences[field] = 0;
    }
  }

  // Initialize deprecated counts
  for (const depKey of Object.keys(DEPRECATED_LEGACY_MAP)) {
    report.deprecatedOccurrences[depKey] = 0;
  }

  for (const platform of PLATFORMS) {
    const files = collectFiles(platform.path);
    report.totalFilesScanned += files.length;
    report.platformMetrics[platform.id] = {
      name: platform.name,
      filesCount: files.length,
      canonicalCount: 0,
      deprecatedCount: 0,
      deprecatedHits: {}
    };

    for (const filePath of files) {
      const content = fs.readFileSync(filePath, 'utf8');

      // Canonical matches
      for (const canonicalField of Object.keys(report.canonicalOccurrences)) {
        const regex = new RegExp(`\\b${canonicalField}\\b`, 'g');
        const matches = content.match(regex);
        if (matches) {
          report.canonicalOccurrences[canonicalField] += matches.length;
          report.platformMetrics[platform.id].canonicalCount += matches.length;
          report.totalCanonicalUsages += matches.length;
        }
      }

      // Deprecated matches
      for (const depField of Object.keys(DEPRECATED_LEGACY_MAP)) {
        const regex = new RegExp(`\\b${depField}\\b`, 'g');
        const matches = content.match(regex);
        if (matches) {
          report.deprecatedOccurrences[depField] += matches.length;
          report.platformMetrics[platform.id].deprecatedCount += matches.length;
          report.totalDeprecatedUsages += matches.length;
          report.platformMetrics[platform.id].deprecatedHits[depField] =
            (report.platformMetrics[platform.id].deprecatedHits[depField] || 0) + matches.length;
        }
      }
    }
  }

  // Print Summary
  console.log(`Audited ${PLATFORMS.length} Applications / Codebases, Total Files: ${report.totalFilesScanned}\n`);

  console.log('--------------------------------------------------------------------------------');
  console.log(' PLATFORM-BY-PLATFORM COMPLIANCE SUMMARY                                        ');
  console.log('--------------------------------------------------------------------------------');
  for (const p of PLATFORMS) {
    const m = report.platformMetrics[p.id];
    console.log(`[${m.name}]`);
    console.log(`   Source Files Scanned  : ${m.filesCount}`);
    console.log(`   Canonical Usages      : ${m.canonicalCount}`);
    console.log(`   Deprecated Usages     : ${m.deprecatedCount}`);
    if (m.deprecatedCount > 0) {
      const topDeps = Object.entries(m.deprecatedHits).slice(0, 5).map(([k, v]) => `${k}(${v})`).join(', ');
      console.log(`   Top Deprecations      : ${topDeps}`);
    }
    console.log('');
  }

  console.log('--------------------------------------------------------------------------------');
  console.log(' CANONICAL ENTITY USAGES ACROSS ALL 8 CODEBASES                                 ');
  console.log('--------------------------------------------------------------------------------');
  for (const [domain, fields] of Object.entries(CANONICAL_DICTIONARY)) {
    let domainTotal = 0;
    for (const f of fields) domainTotal += (report.canonicalOccurrences[f] || 0);
    console.log(`\n• [${domain.toUpperCase()}] Total: ${domainTotal} references`);
    for (const field of fields) {
      const count = report.canonicalOccurrences[field] || 0;
      if (count > 0) {
        console.log(`   - ${field.padEnd(35)} : ${count.toString().padStart(4)}`);
      }
    }
  }

  console.log('\n================================================================================');
  console.log(' ENTERPRISE COMPLIANCE METRICS                                                  ');
  console.log('================================================================================');
  console.log(`Total Source Files Analyzed     : ${report.totalFilesScanned}`);
  console.log(`Total Canonical Field Usages    : ${report.totalCanonicalUsages}`);
  console.log(`Total Deprecated Legacy Hits    : ${report.totalDeprecatedUsages}`);
  const complianceScore = ((report.totalCanonicalUsages / (report.totalCanonicalUsages + report.totalDeprecatedUsages || 1)) * 100).toFixed(2);
  console.log(`Global Standard Compliance Rate : ${complianceScore}%`);
  console.log('================================================================================\n');

  return report;
}

if (process.argv[1] && process.argv[1].endsWith('audit-enterprise-naming.js')) {
  runEnterpriseAudit().catch((err) => {
    console.error('Enterprise Audit Failed:', err);
    process.exit(1);
  });
}
