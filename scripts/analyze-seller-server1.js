import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { CANONICAL_DICTIONARY, DEPRECATED_LEGACY_MAP } from './audit-enterprise-naming.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

// Extended check for seller1 & server1
const EXTENDED_LEGACY = {
  ...DEPRECATED_LEGACY_MAP,
  sellerName: 'seller_full_name',
  fullName: 'seller_full_name / buyer_full_name / delivery_full_name / admin_full_name',
  sellerInfo: 'seller_*',
  productName: 'product_name',
  sellingPrice: 'product_price',
  discountPrice: 'product_discount_price',
  stockQuantity: 'product_stock_quantity',
  totalAmount: 'order_total_amount',
  paymentStatus: 'order_payment_status / payment_status',
  paymentMethod: 'order_payment_method / payment_method',
  deliveryStatus: 'order_shipping_status / delivery_status',
  isDefault: 'address_is_default',
  validFrom: 'coupon_valid_from',
  validUntil: 'coupon_valid_until'
};

function collectFiles(dir) {
  const fileList = [];
  if (!fs.existsSync(dir)) return fileList;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!['node_modules', '.next', 'dist', 'coverage', '.git', '_deprecated'].includes(entry.name)) {
        fileList.push(...collectFiles(fullPath));
      }
    } else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) {
      fileList.push(fullPath);
    }
  }
  return fileList;
}

function analyzeTarget(targetDir, name) {
  const files = collectFiles(targetDir);
  const fileHits = {};
  const termCounts = {};

  for (const file of files) {
    const rel = path.relative(ROOT_DIR, file);
    const content = fs.readFileSync(file, 'utf8');
    for (const [dep, canon] of Object.entries(EXTENDED_LEGACY)) {
      const regex = new RegExp(`\\b${dep}\\b`, 'g');
      const matches = content.match(regex);
      if (matches) {
        if (!fileHits[rel]) fileHits[rel] = [];
        fileHits[rel].push({ term: dep, count: matches.length, canon });
        termCounts[dep] = (termCounts[dep] || 0) + matches.length;
      }
    }
  }

  return { name, filesCount: files.length, fileHits, termCounts };
}

const s1Be = analyzeTarget(path.join(ROOT_DIR, 'server1', 'src'), 'server1 (Backend)');
const s1Fe = analyzeTarget(path.join(ROOT_DIR, 'seller1', 'src'), 'seller1 (Frontend)');

console.log('=== SERVER1 ANALYSIS ===');
console.log('Total files:', s1Be.filesCount);
console.log('Total files with legacy hits:', Object.keys(s1Be.fileHits).length);
console.log('Term counts:', JSON.stringify(s1Be.termCounts, null, 2));

console.log('\n=== SELLER1 ANALYSIS ===');
console.log('Total files:', s1Fe.filesCount);
console.log('Total files with legacy hits:', Object.keys(s1Fe.fileHits).length);
console.log('Term counts:', JSON.stringify(s1Fe.termCounts, null, 2));

fs.writeFileSync(
  path.join(ROOT_DIR, 'scripts', 'analysis-results.json'),
  JSON.stringify({ server1: s1Be, seller1: s1Fe }, null, 2)
);
console.log('\nWrote detailed hits to scripts/analysis-results.json');
