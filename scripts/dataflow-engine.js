#!/usr/bin/env node

/**
 * OpenTrade Dynamic Dataflow Introspection & Real-Time Sync Engine
 * 
 * Scans all 4 platforms (seller1, buyer2, deliver3, admin),
 * their 4 backend microservices (server1, server2, server3, server4),
 * and 7 database schemas (3 Neon PostgreSQL + 4 MongoDB Atlas).
 * 
 * Features:
 *  - Automated AST/Regex route, model, and inter-service call extraction
 *  - File watcher that detects code changes in real time
 *  - Server-Sent Events (SSE) server for instant diagram auto-update
 *  - Live microservice health check pinger
 *  - Standalone HTTP server for the interactive visualizer
 */

import fs from 'fs';
import path from 'path';
import http from 'http';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const PORT = process.env.DATAFLOW_PORT ? parseInt(process.env.DATAFLOW_PORT, 10) : 8088;
const DOCS_DIR = path.join(ROOT_DIR, 'scripts');
const MANIFEST_PATH = path.join(DOCS_DIR, 'dataflow-manifest.json');
const GRAPHIFY_MANIFEST_PATH = path.join(ROOT_DIR, 'graphify-out', 'dataflow-manifest.json');
const HTML_DIAGRAM_PATH = path.join(DOCS_DIR, 'interactive_data_flow_diagram.html');

// Connected SSE clients
const sseClients = new Set();

// Read file safely
function readFileSafe(filePath) {
  try {
    if (fs.existsSync(filePath)) {
      return fs.readFileSync(filePath, 'utf8');
    }
  } catch (err) {
    // ignore
  }
  return '';
}

// Find all files in a directory matching an extension filter
function walkFiles(dir, exts = ['.js', '.ts', '.mjs', '.prisma']) {
  const results = [];
  if (!fs.existsSync(dir)) return results;

  function recurse(current) {
    const list = fs.readdirSync(current, { withFileTypes: true });
    for (const dirent of list) {
      const fullPath = path.join(current, dirent.name);
      if (dirent.isDirectory()) {
        if (dirent.name !== 'node_modules' && dirent.name !== '.git' && dirent.name !== '.next') {
          recurse(fullPath);
        }
      } else if (dirent.isFile()) {
        const ext = path.extname(dirent.name);
        if (exts.includes(ext)) {
          results.push(fullPath);
        }
      }
    }
  }
  recurse(dir);
  return results;
}

// Parse Express & Router route definitions from file contents
function extractRoutesFromContent(content, relativeFilePath) {
  const routes = [];
  const routeRegex = /(?:router|app)\.(get|post|put|patch|delete)\s*\(\s*['"`]([^'"`]+)['"`]/gi;
  let match;
  while ((match = routeRegex.exec(content)) !== null) {
    const method = match[1].toUpperCase();
    const routePath = match[2];
    routes.push({
      method,
      path: routePath,
      file: relativeFilePath.replace(/\\/g, '/')
    });
  }
  return routes;
}

// Scan Server 1 (Seller Backend)
function scanServer1() {
  const s1Dir = path.join(ROOT_DIR, 'server1', 'src');
  const files = walkFiles(s1Dir);
  const routes = [];
  const models = [];
  const interServiceCalls = [];

  for (const f of files) {
    const rel = path.relative(ROOT_DIR, f);
    const content = readFileSafe(f);
    routes.push(...extractRoutesFromContent(content, rel));

    // Models
    if (f.includes('model') || f.includes('Entity')) {
      const modelMatch = content.match(/model\s*\(\s*['"`]([^'"`]+)['"`]/i) || content.match(/class\s+([A-Za-z0-9_]+)/);
      if (modelMatch) {
        models.push({ name: modelMatch[1], file: rel.replace(/\\/g, '/') });
      }
    }

    // Inter-service calls
    if (content.includes('BUYER_BACKEND_URL') || content.includes('/api/internal/')) {
      const callMatches = content.match(/['"`](https?:\/\/[^'"`]+|\/api\/internal\/[^'"`]+)['"`]/g) || [];
      for (const m of callMatches) {
        interServiceCalls.push({ target: m.replace(/['"`]/g, ''), file: rel.replace(/\\/g, '/') });
      }
    }
  }

  return {
    id: 'server1',
    name: 'Seller Backend',
    port: 5001,
    routesCount: routes.length,
    routes,
    models,
    interServiceCalls
  };
}

// Scan Server 2 (Buyer Backend)
function scanServer2() {
  const s2Dir = path.join(ROOT_DIR, 'server2', 'src');
  const files = walkFiles(s2Dir);
  const routes = [];
  const models = [];
  const interServiceCalls = [];

  for (const f of files) {
    const rel = path.relative(ROOT_DIR, f);
    const content = readFileSafe(f);
    routes.push(...extractRoutesFromContent(content, rel));

    if (content.includes('SELLER_BACKEND_URL') || content.includes('/api/internal/')) {
      const callMatches = content.match(/['"`](\/api\/internal\/[^'"`]+)['"`]/g) || [];
      for (const m of callMatches) {
        interServiceCalls.push({ target: m.replace(/['"`]/g, ''), file: rel.replace(/\\/g, '/') });
      }
    }
  }

  // Parse Prisma models
  const prismaSchemaPath = path.join(ROOT_DIR, 'server2', 'prisma', 'schema.prisma');
  const prismaContent = readFileSafe(prismaSchemaPath);
  const prismaModelRegex = /model\s+([A-Za-z0-9_]+)\s*\{([^}]+)\}/g;
  let pMatch;
  while ((pMatch = prismaModelRegex.exec(prismaContent)) !== null) {
    const modelName = pMatch[1];
    const body = pMatch[2];
    const tableMapMatch = body.match(/@@map\s*\(\s*['"`]([^'"`]+)['"`]\)/);
    const tableName = tableMapMatch ? tableMapMatch[1] : modelName;
    models.push({
      name: modelName,
      tableName,
      type: 'Prisma PostgreSQL',
      file: 'server2/prisma/schema.prisma'
    });
  }

  return {
    id: 'server2',
    name: 'Buyer Backend',
    port: 5002,
    routesCount: routes.length,
    routes,
    models,
    interServiceCalls
  };
}

// Scan Server 3 (Delivery Backend)
function scanServer3() {
  const s3Dir = path.join(ROOT_DIR, 'server3', 'src');
  const files = walkFiles(s3Dir);
  const routes = [];
  const models = [];
  const interServiceCalls = [];

  for (const f of files) {
    const rel = path.relative(ROOT_DIR, f);
    const content = readFileSafe(f);
    routes.push(...extractRoutesFromContent(content, rel));

    if (content.includes('DELIVERY_INTERNAL_API_KEY') || content.includes('/api/internal/')) {
      const callMatches = content.match(/['"`](\/api\/internal\/[^'"`]+)['"`]/g) || [];
      for (const m of callMatches) {
        interServiceCalls.push({ target: m.replace(/['"`]/g, ''), file: rel.replace(/\\/g, '/') });
      }
    }
  }

  return {
    id: 'server3',
    name: 'Delivery Backend',
    port: 5003,
    routesCount: routes.length,
    routes,
    models,
    interServiceCalls
  };
}

// Scan Server 4 (Admin Backend)
function scanServer4() {
  const s4Dir = path.join(ROOT_DIR, 'server4', 'src');
  const files = walkFiles(s4Dir);
  const routes = [];
  const models = [];
  const interServiceCalls = [];

  for (const f of files) {
    const rel = path.relative(ROOT_DIR, f);
    const content = readFileSafe(f);
    routes.push(...extractRoutesFromContent(content, rel));

    if (content.includes('SELLER_BACKEND_URL') || content.includes('BUYER_BACKEND_URL') || content.includes('DELIVERY_BACKEND_URL')) {
      const callMatches = content.match(/['"`](\/api\/internal\/[^'"`]+)['"`]/g) || [];
      for (const m of callMatches) {
        interServiceCalls.push({ target: m.replace(/['"`]/g, ''), file: rel.replace(/\\/g, '/') });
      }
    }
  }

  return {
    id: 'server4',
    name: 'Admin Backend',
    port: 5004,
    routesCount: routes.length,
    routes,
    models,
    interServiceCalls
  };
}

// Scan Frontend Platforms
function scanFrontends() {
  const platforms = [
    { id: 'seller1', name: 'Seller Frontend', dir: 'seller1', defaultPort: 3001, bePort: 5001 },
    { id: 'buyer2', name: 'Buyer Frontend', dir: 'buyer2', defaultPort: 3002, bePort: 5002 },
    { id: 'deliver3', name: 'Delivery Frontend', dir: 'deliver3', defaultPort: 3003, bePort: 5003 },
    { id: 'admin', name: 'Admin Frontend', dir: 'admin', defaultPort: 3004, bePort: 5004 }
  ];

  return platforms.map(p => {
    const envLocal = readFileSafe(path.join(ROOT_DIR, p.dir, '.env.local'));
    const portMatch = envLocal.match(/PORT\s*=\s*(\d+)/i);
    const apiMatch = envLocal.match(/NEXT_PUBLIC_API_BASE_URL\s*=\s*([^\r\n]+)/i);
    const socketMatch = envLocal.match(/NEXT_PUBLIC_SOCKET_PATH\s*=\s*([^\r\n]+)/i);

    return {
      ...p,
      port: portMatch ? parseInt(portMatch[1], 10) : p.defaultPort,
      apiBaseUrl: apiMatch ? apiMatch[1].trim() : `http://localhost:${p.bePort}`,
      socketPath: socketMatch ? socketMatch[1].trim() : '/socket.io'
    };
  });
}

// Generate the Master Dataflow Manifest
export function generateDataflowManifest() {
  const timestamp = new Date().toISOString();

  const server1 = scanServer1();
  const server2 = scanServer2();
  const server3 = scanServer3();
  const server4 = scanServer4();
  const frontends = scanFrontends();

  // Full Database Inventory Definitions
  const databases = [
    {
      id: 'seller_neon_db',
      number: 1,
      name: 'Seller Neon DB',
      engine: 'PostgreSQL 17',
      host: 'ep-lingering-dust-aigrke3a-pooler (AWS us-east-1)',
      masterService: 'server1',
      connectionEnv: 'SELLER_NEON_DATABASE_URL',
      role: 'Seller Authentication, KYC, Financial Wallets & Ledger',
      tables: [
        { name: 'seller_users', type: 'Primary Identity', pkey: 'user_id', rowsApprox: 6 },
        { name: 'seller_addresses', type: 'Physical Store & Warehouse', pkey: 'address_id', rowsApprox: 0 },
        { name: 'seller_business_details', type: 'GSTIN, PAN & Company Legal', pkey: 'seller_id', rowsApprox: 0 },
        { name: 'seller_payment_accounts', type: 'Bank Details, IFSC & UPI', pkey: 'account_id', rowsApprox: 0 },
        { name: 'seller_wallets', type: 'Available Escrow Balance', pkey: 'wallet_id', rowsApprox: 0 },
        { name: 'seller_transactions', type: 'Double-entry Accounting Ledger', pkey: 'transaction_id', rowsApprox: 0 },
        { name: 'seller_payout_requests', type: 'Bank Wire & Withdrawal Requests', pkey: 'payout_id', rowsApprox: 0 },
        { name: 'seller_roles', type: 'RBAC Roles', pkey: 'role_id', rowsApprox: 0 },
        { name: 'seller_permissions', type: 'Granular Privileges', pkey: 'permission_id', rowsApprox: 0 }
      ]
    },
    {
      id: 'buyer_neon_db',
      number: 2,
      name: 'Buyer Neon DB',
      engine: 'PostgreSQL 17',
      host: 'ep-square-heart-anbd48kl-pooler (AWS us-east-1)',
      masterService: 'server2',
      connectionEnv: 'BUYER_NEON_DATABASE_URL',
      role: 'Customer Authentication, Lean Cart, Order Invoices & Service Bookings',
      tables: [
        { name: 'buyer_users', type: 'Customer Accounts', pkey: 'user_id / buyer_id', rowsApprox: 1 },
        { name: 'buyer_address', type: 'Shipping Addresses', pkey: 'id', rowsApprox: 1 },
        { name: 'buyer_cart', type: 'Lean Cart (item_id + qty ONLY)', pkey: 'id', rowsApprox: 0 },
        { name: 'orders', type: 'Authoritative Order Invoicing', pkey: 'order_id', rowsApprox: 1 },
        { name: 'order_items', type: 'Immutable Purchase Snapshot', pkey: 'order_item_id', rowsApprox: 1 },
        { name: 'bookings', type: 'Scheduled Technician Appointments', pkey: 'booking_id', rowsApprox: 0 },
        { name: 'cms_pages', type: 'Content Pages', pkey: 'key', rowsApprox: 0 }
      ]
    },
    {
      id: 'delivery_neon_db',
      number: 3,
      name: 'Delivery Neon DB',
      engine: 'PostgreSQL 17',
      host: 'ep-snowy-glitter-amrjnlqe-pooler (AWS us-east-1)',
      masterService: 'server3',
      connectionEnv: 'DELIVERY_NEON_DATABASE_URL',
      role: 'Workforce Credentials, Corporate Accounts, Agent Wallets & Commissions',
      tables: [
        { name: 'delivery_agents', type: 'Courier Authentication', pkey: 'id / agent_id', rowsApprox: 2 },
        { name: 'service_operators', type: 'Certified Technician Accounts', pkey: 'id / operator_id', rowsApprox: 2 },
        { name: 'employee_accounts', type: 'Corporate Staff Credentials', pkey: 'employee_id', rowsApprox: 0 },
        { name: 'employee_wallets', type: 'Delivery Agent Earnings Balance', pkey: 'wallet_id', rowsApprox: 0 },
        { name: 'employee_transactions', type: 'Per-order Commission Ledger', pkey: 'transaction_id', rowsApprox: 0 }
      ]
    },
    {
      id: 'seller_mongo_db',
      number: 4,
      name: 'Seller MongoDB Atlas',
      engine: 'MongoDB Atlas',
      host: 'opentrade-seller.8whrh0v.mongodb.net / opentrade_seller_db',
      masterService: 'server1',
      connectionEnv: 'SELLER_MONGO_DATABASE_URL',
      role: 'Canonical Product/Service Catalog, Live Inventory & Shipments',
      collections: [
        { name: 'products', type: 'Canonical Catalog Specifications', pkey: 'product_id', docsApprox: 6 },
        { name: 'price_inventory_management', type: 'SSOT for Stock & Live Sale Prices', pkey: 'productId', docsApprox: 7 },
        { name: 'shops', type: 'Storefront Branding & Operating Hours', pkey: 'shopId', docsApprox: 6 },
        { name: 'services', type: 'Canonical Home/Trade Services', pkey: 'service_id', docsApprox: 1 },
        { name: 'price_policies_management', type: 'Service Cancellation & Reschedule Rules', pkey: 'serviceId', docsApprox: 1 },
        { name: 'shipments', type: 'Order Fulfillment & Milestone History', pkey: 'shipment_id', docsApprox: 2 },
        { name: 'return_requests', type: 'Return Authorizations & Refunds', pkey: 'return_id', docsApprox: 2 }
      ]
    },
    {
      id: 'buyer_mongo_db',
      number: 5,
      name: 'Buyer MongoDB Atlas',
      engine: 'MongoDB Atlas',
      host: 'openedtrade-buyer.pskkbtl.mongodb.net / opentrade_buyer_db',
      masterService: 'server2',
      connectionEnv: 'BUYER_MONGO_DATABASE_URL',
      role: 'Real-time Messaging, Customer Inquiries & Verified Reviews SSOT',
      collections: [
        { name: 'buyer_messages', type: 'Direct Chat Messages & Media Attachments', pkey: '_id', docsApprox: 3 },
        { name: 'conversations', type: 'Chat Thread Metadata & Unread Counters', pkey: '_id', docsApprox: 1 },
        { name: 'notifications', type: 'In-app Push Alerts (Order, Inquiries)', pkey: '_id', docsApprox: 1 },
        { name: 'reviews_&_ratings', type: 'SSOT for Verified Ratings & Seller Replies', pkey: 'review_id', docsApprox: 0 },
        { name: 'customer_inquiries', type: 'Pre-sale Support Tickets', pkey: '_id', docsApprox: 0 }
      ]
    },
    {
      id: 'workforce_mongo_db',
      number: 6,
      name: 'Workforce MongoDB Atlas',
      engine: 'MongoDB Atlas',
      host: 'opentrade-workforce.bweghe1.mongodb.net / opentrade_workforce_db',
      masterService: 'server3',
      connectionEnv: 'DELIVERY_MONGO_DATABASE_URL',
      role: 'Operational Courier Profiles, Vehicle Types & Route Assignments',
      collections: [
        { name: 'delivery_agents', type: 'Operational Profiles & Preferred Zones', pkey: 'agentId', docsApprox: 2 },
        { name: 'service_executors', type: 'Technician Trade Categories & Skills', pkey: 'operatorId', docsApprox: 2 },
        { name: 'delivery_assignments', type: 'Live Route Dispatch Manifests', pkey: '_id', docsApprox: 0 },
        { name: 'service_assignments', type: 'Technician Service Job Manifests', pkey: '_id', docsApprox: 0 }
      ]
    },
    {
      id: 'admin_mongo_db',
      number: 7,
      name: 'Admin MongoDB Atlas',
      engine: 'MongoDB Atlas',
      host: 'opentrade-admin.yo1uljq.mongodb.net / opentrade_admin_db',
      masterService: 'server4',
      connectionEnv: 'ADMIN_MONGO_DATABASE_URL',
      role: 'Superadmin Accounts, Immutable Audit Trails & Runtime Flags',
      collections: [
        { name: 'admin_accounts', type: 'Superadmin Credentials', pkey: '_id', docsApprox: 0 },
        { name: 'audit_logs', type: 'Immutable Platform Mutation Trails', pkey: '_id', docsApprox: 0 },
        { name: 'admin_activity_logs', type: 'Administrative Query Logs', pkey: '_id', docsApprox: 0 },
        { name: 'security_logs', type: 'Access & Authentication Telemetry', pkey: '_id', docsApprox: 0 },
        { name: 'feature_flags', type: 'Runtime Feature Controls', pkey: '_id', docsApprox: 0 }
      ]
    }
  ];

  // Cross-Platform Dataflow Scenarios
  const flows = [
    {
      id: 'flow-1',
      key: 'catalog',
      title: 'Merchant Onboarding & Canonical Catalog Sync',
      summary: 'Seller registers in Postgres, configures storefront in Mongo, publishes products & pricing with atomic dual-engine writes.',
      steps: [
        { from: 'seller1:3001', to: 'server1:5001', action: 'POST /api/auth/register', payload: '{ fullName, email, password }' },
        { from: 'server1:5001', to: 'seller_neon_db', action: 'INSERT INTO seller_users & seller_wallets' },
        { from: 'seller1:3001', to: 'server1:5001', action: 'POST /api/shops', payload: '{ spaceName, logo, hours }' },
        { from: 'server1:5001', to: 'seller_mongo_db', action: 'db.shops.insertOne(...) + Sync profile_photo_url to Neon' },
        { from: 'seller1:3001', to: 'server1:5001', action: 'POST /api/products', payload: '{ productName, attributes, price, stock }' },
        { from: 'server1:5001', to: 'seller_mongo_db', action: 'db.products.insertOne(...) & db.price_inventory_management.insertOne(...)' }
      ]
    },
    {
      id: 'flow-2',
      key: 'order',
      title: 'Order Checkout, Atomic Inventory Deduction & Fulfillment Sync',
      summary: 'Buyer checkout invokes atomic stock deduction on Seller Mongo, invoices in Buyer Neon, and notifies Seller for shipment registration.',
      steps: [
        { from: 'buyer2:3002', to: 'server2:5002', action: 'POST /api/buyer/orders', payload: '{ address_id, payment_method, buy_now_item }' },
        { from: 'server2:5002', to: 'server1:5001', action: 'POST /api/internal/inventory/deduct', payload: '[{ productId, quantity }]' },
        { from: 'server1:5001', to: 'seller_mongo_db', action: 'db.price_inventory_management.findOneAndUpdate({ stock: { $gte: qty } }, { $inc: { stock: -qty } })' },
        { from: 'server2:5002', to: 'buyer_neon_db', action: 'INSERT INTO orders & order_items (Immutable historical snapshot)' },
        { from: 'server2:5002', to: 'server1:5001', action: 'POST /api/internal/orders/created (Async Event)', payload: '{ orderId, sellerId, totalAmount }' },
        { from: 'server1:5001', to: 'seller_mongo_db', action: 'db.shipments.insertOne({ order_id, status: "pending" })' }
      ]
    },
    {
      id: 'flow-3',
      key: 'delivery',
      title: 'Courier Dispatch, Live GPS Tracking & Handover Proof',
      summary: 'Seller/Admin dispatches order to Delivery platform, courier accepts and streams live GPS updates to the buyer map.',
      steps: [
        { from: 'server1 / server4', to: 'server3:5003', action: 'POST /api/internal/workforce/assignments/delivery', payload: '{ orderId, agentId }' },
        { from: 'server3:5003', to: 'workforce_mongo_db', action: 'db.delivery_assignments.insertOne(...) + UPDATE orders.delivery_status = "assigned"' },
        { from: 'deliver3:3003', to: 'server3:5003', action: 'PATCH /api/delivery/orders/:id/status { status: "picked_up" }' },
        { from: 'deliver3:3003', to: 'server3:5003', action: 'POST /api/delivery/location/update { lat, lng } (Every 10s)' },
        { from: 'server3:5003', to: 'buyer2:3002', action: 'WebSocket Broadcast (agent:location -> Live Map Marker)' },
        { from: 'deliver3:3003', to: 'server3:5003', action: 'POST /api/delivery/orders/:id/proof { otp, photoUrl, codCollected }' },
        { from: 'server3:5003', to: 'buyer_neon_db', action: 'UPDATE orders SET delivery_status = "delivered", status = "delivered"' },
        { from: 'server3:5003', to: 'delivery_neon_db', action: 'UPDATE employee_wallets SET balance = balance + commission' }
      ]
    },
    {
      id: 'flow-4',
      key: 'booking',
      title: 'Service Appointments & Certified Technician Dispatch',
      summary: 'Buyer schedules home service, provider receives event notification, certified operator executes and completes job.',
      steps: [
        { from: 'buyer2:3002', to: 'server2:5002', action: 'POST /api/buyer/bookings', payload: '{ service_id, provider_id, bookingDate, timeSlot }' },
        { from: 'server2:5002', to: 'buyer_neon_db', action: 'INSERT INTO bookings (status: "pending")' },
        { from: 'server2:5002', to: 'server1:5001', action: 'POST /api/internal/bookings/created', payload: '{ bookingId, providerId, serviceId }' },
        { from: 'server2:5002', to: 'server3:5003', action: 'POST /api/internal/workforce/assignments/service', payload: '{ bookingId, operatorId }' },
        { from: 'server3:5003', to: 'workforce_mongo_db', action: 'db.service_assignments.insertOne(...) + UPDATE bookings SET status = "confirmed"' },
        { from: 'deliver3:3003', to: 'server3:5003', action: 'PATCH /api/executor/tasks/:id/status { completionStatus: "completed" }' }
      ]
    },
    {
      id: 'flow-5',
      key: 'chat',
      title: 'Customer Inquiries & Unified Review SSOT',
      summary: 'Direct real-time chat between buyer and seller, plus review ratings stored solely in Buyer Mongo and dynamically queried by Seller & Admin.',
      steps: [
        { from: 'buyer2:3002', to: 'server2:5002', action: 'POST /api/messages', payload: '{ receiverId: "SLR-1", text: "..." }' },
        { from: 'server2:5002', to: 'buyer_mongo_db', action: 'db.buyer_messages.insertOne(...) & db.conversations.updateOne(...)' },
        { from: 'server2:5002', to: 'server1:5001', action: 'POST /api/internal/messages/sync', payload: '{ event: "message:created", message }' },
        { from: 'server1:5001', to: 'seller1:3001', action: 'WebSocket push (message:new -> Real-time Seller Inbox)' },
        { from: 'seller1:3001', to: 'server1:5001', action: 'GET /api/seller/reviews' },
        { from: 'server1:5001', to: 'server2:5002', action: 'GET /api/internal/reviews (Dynamically fetched from Buyer Mongo SSOT)' }
      ]
    },
    {
      id: 'flow-6',
      key: 'finance',
      title: 'Double-Entry Accounting, Wallets & Admin Bank Payouts',
      summary: 'Delivered orders release escrow into seller wallet; seller requests payout; admin audits bank details and disburses with UTR.',
      steps: [
        { from: 'server1:5001', to: 'seller_neon_db', action: 'INSERT INTO seller_transactions (credit) & UPDATE seller_wallets' },
        { from: 'seller1:3001', to: 'server1:5001', action: 'POST /api/financial/payout-requests', payload: '{ amount: 10000, method: "bank" }' },
        { from: 'server1:5001', to: 'seller_neon_db', action: 'INSERT INTO seller_payout_requests (status: "pending")' },
        { from: 'admin:3004', to: 'server4:5004', action: 'GET /admin/financials/payouts' },
        { from: 'server4:5004', to: 'server1:5001', action: 'GET /api/internal/financials/payout-requests' },
        { from: 'admin:3004', to: 'server4:5004', action: 'POST /admin/financials/payouts/:id/approve { utrNumber: "UTR..." }' },
        { from: 'server4:5004', to: 'server1:5001', action: 'POST /api/internal/financials/payouts/:id/approve' },
        { from: 'server1:5001', to: 'seller_neon_db', action: 'UPDATE seller_payout_requests (approved) & DEBIT seller_wallets' }
      ]
    },
    {
      id: 'flow-7',
      key: 'admin',
      title: 'Admin Global Governance, Moderation & Audit Telemetry',
      summary: 'Admin control plane securely orchestrates all 3 domains via serviceClients.ts and persists immutable audit trails in Admin Mongo.',
      steps: [
        { from: 'admin:3004', to: 'server4:5004', action: 'GET /admin/overview' },
        { from: 'server4:5004', to: 'server1:5001', action: 'GET /api/internal/shops (Header: x-internal-service-key)' },
        { from: 'server4:5004', to: 'server2:5002', action: 'GET /api/internal/stats (Header: x-internal-service-key)' },
        { from: 'server4:5004', to: 'server3:5003', action: 'GET /api/internal/workforce/stats (Header: x-internal-service-key)' },
        { from: 'server4:5004', to: 'admin_mongo_db', action: 'db.admin_activity_logs.insertOne({ action: "view_overview" })' }
      ]
    }
  ];

  const totalRoutes = server1.routesCount + server2.routesCount + server3.routesCount + server4.routesCount;

  return {
    meta: {
      generatedAt: timestamp,
      version: '2.0.0',
      totalPlatforms: 4,
      totalBackends: 4,
      totalDatabases: 7,
      totalRoutesScanned: totalRoutes,
      totalFlows: flows.length
    },
    frontends,
    backends: {
      server1,
      server2,
      server3,
      server4
    },
    databases,
    flows
  };
}

// Broadcast SSE event to all connected browsers
function broadcastSSE(event, data) {
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(payload);
    } catch (e) {
      sseClients.delete(res);
    }
  }
}

// Update Manifest files on disk
function writeManifestToDisk(manifest) {
  const jsonStr = JSON.stringify(manifest, null, 2);
  try {
    fs.mkdirSync(DOCS_DIR, { recursive: true });
    fs.writeFileSync(MANIFEST_PATH, jsonStr, 'utf8');

    const graphifyDir = path.join(ROOT_DIR, 'graphify-out');
    if (fs.existsSync(graphifyDir)) {
      fs.writeFileSync(GRAPHIFY_MANIFEST_PATH, jsonStr, 'utf8');
    }
    console.log(`\x1b[32m[MANIFEST]\x1b[0m Updated dataflow-manifest.json (${manifest.meta.totalRoutesScanned} routes scanned)`);
  } catch (err) {
    console.error('Failed to write manifest:', err);
  }
}

// Live Ping Check for local ports
async function checkServiceHealth(port) {
  return new Promise((resolve) => {
    const req = http.get(`http://localhost:${port}/health`, { timeout: 800 }, (res) => {
      resolve({ port, online: res.statusCode === 200, status: res.statusCode });
    });
    req.on('error', () => {
      resolve({ port, online: false, status: 'offline' });
    });
    req.on('timeout', () => {
      req.destroy();
      resolve({ port, online: false, status: 'timeout' });
    });
  });
}

// Start HTTP Server
function startServer() {
  const initialManifest = generateDataflowManifest();
  writeManifestToDisk(initialManifest);

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, `http://${req.headers.host}`);

    // Enable CORS
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-internal-service-key');

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      return res.end();
    }

    // SSE Stream
    if (url.pathname === '/events') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive'
      });
      res.write(`event: connected\ndata: ${JSON.stringify({ message: 'Live dataflow stream connected' })}\n\n`);
      sseClients.add(res);

      req.on('close', () => {
        sseClients.delete(res);
      });
      return;
    }

    // Serve Live Manifest
    if (url.pathname === '/dataflow-manifest.json') {
      const manifest = generateDataflowManifest();
      res.writeHead(200, {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache'
      });
      return res.end(JSON.stringify(manifest, null, 2));
    }

    // Manual Re-scan Endpoint
    if (url.pathname === '/api/scan' && req.method === 'POST') {
      const updatedManifest = generateDataflowManifest();
      writeManifestToDisk(updatedManifest);
      broadcastSSE('update', {
        reason: 'Manual Scan Triggered',
        timestamp: new Date().toISOString(),
        manifest: updatedManifest
      });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ success: true, manifest: updatedManifest }));
    }

    // Live Health Check Endpoint
    if (url.pathname === '/api/health-check') {
      const ports = [5001, 5002, 5003, 5004, 3001, 3002, 3003, 3004];
      const results = await Promise.all(ports.map(p => checkServiceHealth(p)));
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ success: true, services: results }));
    }

    // Serve Interactive HTML Diagram
    if (url.pathname === '/' || url.pathname === '/interactive_data_flow_diagram.html') {
      if (fs.existsSync(HTML_DIAGRAM_PATH)) {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        return res.end(fs.readFileSync(HTML_DIAGRAM_PATH));
      }
    }

    // Fallback 404
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not Found');
  });

  server.listen(PORT, () => {
    console.log('\x1b[1m\x1b[36m====================================================\x1b[0m');
    console.log(`\x1b[1m\x1b[32m⚡ OpenTrade Dataflow Engine Running\x1b[0m`);
    console.log(`  - Visualizer: \x1b[1m\x1b[34mhttp://localhost:${PORT}/interactive_data_flow_diagram.html\x1b[0m`);
    console.log(`  - Manifest:   \x1b[1m\x1b[34mhttp://localhost:${PORT}/dataflow-manifest.json\x1b[0m`);
    console.log(`  - Live SSE:   \x1b[1m\x1b[34mhttp://localhost:${PORT}/events\x1b[0m`);
    console.log('\x1b[1m\x1b[36m====================================================\x1b[0m\n');
  });

  // Watch directories for live changes
  setupWatcher();
}

// Setup Recursive File Watcher
function setupWatcher() {
  const watchTargets = [
    path.join(ROOT_DIR, 'server1', 'src'),
    path.join(ROOT_DIR, 'server2', 'src'),
    path.join(ROOT_DIR, 'server2', 'prisma'),
    path.join(ROOT_DIR, 'server3', 'src'),
    path.join(ROOT_DIR, 'server4', 'src'),
    path.join(ROOT_DIR, 'seller1', '.env.local'),
    path.join(ROOT_DIR, 'buyer2', '.env.local'),
    path.join(ROOT_DIR, 'deliver3', '.env.local'),
    path.join(ROOT_DIR, 'admin', '.env.local')
  ];

  let debounceTimer = null;

  function triggerUpdate(changedPath) {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      const rel = path.relative(ROOT_DIR, changedPath);
      console.log(`\x1b[33m[CHANGE DETECTED]\x1b[0m ${rel} modified -> Re-scanning platforms...`);
      const updated = generateDataflowManifest();
      writeManifestToDisk(updated);
      broadcastSSE('update', {
        changedFile: rel,
        timestamp: new Date().toISOString(),
        manifest: updated
      });
    }, 300);
  }

  for (const target of watchTargets) {
    if (fs.existsSync(target)) {
      try {
        fs.watch(target, { recursive: true }, (eventType, filename) => {
          if (filename && !filename.includes('.git') && !filename.includes('.next')) {
            triggerUpdate(path.join(target, filename));
          }
        });
        console.log(`[WATCHER] Active on ${path.relative(ROOT_DIR, target)}`);
      } catch (err) {
        console.warn(`[WATCHER] Could not watch ${target}:`, err.message);
      }
    }
  }
}

// Self execution
startServer();
