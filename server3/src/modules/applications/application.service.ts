import { AppError } from '../../utils/appError';
import { getMongoDb } from '../../database/mongodb';
import { rawEnv } from '../../config/env';
import { logger } from '../../config/logger';
import { normalizeCategories, normalizeSubcategories } from '../../utils/taxonomy';
import type { DeliveryApplicationInput, ServiceExecutorApplicationInput, UploadManifestInput } from './application.schema';

type ApplicationDocument = UploadManifestInput;

const DELIVERY_APPLICATIONS = 'delivery_agent_applications';
const SERVICE_APPLICATIONS = 'service_executor_applications';
const SHOPS_CACHE_TTL_MS = 30_000;
const SHOPS_CACHE_MAX_ENTRIES = 10;
const SHOPS_FETCH_TIMEOUT_MS = 6_000;

interface ShopCacheEntry {
  expiresAt: number;
  data: EligibleShop[];
}

const eligibleShopsCache = new Map<string, ShopCacheEntry>();

function normalizeShopRoleKey(role?: string): 'delivery-agent' | 'service-executor' | 'all' {
  if (role === 'delivery-agent' || role === 'service-executor') return role;
  return 'all';
}

function getCachedShops(key: string): EligibleShop[] | null {
  const entry = eligibleShopsCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    eligibleShopsCache.delete(key);
    return null;
  }
  return entry.data;
}

function setCachedShops(key: string, data: EligibleShop[]): void {
  if (eligibleShopsCache.size >= SHOPS_CACHE_MAX_ENTRIES && !eligibleShopsCache.has(key)) {
    const oldestKey = eligibleShopsCache.keys().next().value;
    if (oldestKey !== undefined) {
      eligibleShopsCache.delete(oldestKey);
    }
  }
  eligibleShopsCache.set(key, {
    expiresAt: Date.now() + SHOPS_CACHE_TTL_MS,
    data,
  });
}

export interface EligibleShop {
  shop_id: string;
  seller_id: string;
  shop_name: string;
  shopType: 'goods' | 'services' | 'hybrid_seller';
  sellerTypeLabel: string;
  shopStatus: string;
  city?: string;
  state?: string;
  address?: string;
  description?: string;
}

function clean(value: unknown) {
  return String(value ?? '').trim();
}

async function createApplication(collectionName: string, role: 'delivery-agent' | 'service-executor', body: Record<string, unknown>) {
  const collection = getMongoDb().collection(collectionName);
  const applicationId = String(body.applicationId || body.applicationNumber || `${role === 'delivery-agent' ? 'DLV' : 'EXE'}-APP-${Date.now()}`);
  const now = new Date().toISOString();
  const addressLine1 = clean(body.address_line_1 || body.address);
  const uploads = Array.isArray(body.uploads)
    ? body.uploads
    : Array.isArray(body.documents)
      ? body.documents
      : [];
  const document = {
    applicationId,
    role,
    fullName: clean(body.fullName),
    phone: clean(body.phone),
    email: clean(body.email),
    shop_id: clean(body.shop_id),
    shop_name: clean(body.shop_name),
    seller_id: clean(body.seller_id),
    address_line_1: addressLine1,
    address: addressLine1,
    city: clean(body.city),
    state: clean(body.state),
    country: clean(body.country),
    address_pin_code: clean(body.address_pin_code),
    status: 'pending',
    submittedAt: now,
    updatedAt: now,
    uploads,
    ...(role === 'service-executor'
      ? {
          categories: normalizeCategories(body.categories, ['general']),
          subcategories: normalizeSubcategories(body.subcategories, []),
        }
      : {}),
    draft: body,
  };

  await collection.updateOne({ applicationId }, { $set: document }, { upsert: true });
  return document;
}

export const applicationService = {
  async getEligibleShops(role?: string): Promise<EligibleShop[]> {
    const cacheKey = normalizeShopRoleKey(role);
    const cached = getCachedShops(cacheKey);
    if (cached && cached.length > 0) {
      return cached;
    }

    const fetchFromAdmin = async (): Promise<any[]> => {
      const response = await fetch(`${rawEnv.ADMIN_API_URL}/shops`, {
        headers: {
          'x-admin-secret': rawEnv.ADMIN_SECRET_KEY,
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(SHOPS_FETCH_TIMEOUT_MS),
      });
      if (!response.ok) {
        throw new Error(`Admin shops API returned HTTP ${response.status}`);
      }
      const json = await response.json() as any;
      return Array.isArray(json?.users) ? json.users : Array.isArray(json?.shops) ? json.shops : [];
    };

    const fetchFromSeller = async (): Promise<any[]> => {
      const sellerRes = await fetch(`${rawEnv.SELLER_BACKEND_URL}/api/internal/shops?page=1&limit=200`, {
        headers: {
          'x-internal-service-key': rawEnv.SELLER_INTERNAL_API_KEY,
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(SHOPS_FETCH_TIMEOUT_MS),
      });
      if (!sellerRes.ok) {
        throw new Error(`Seller internal shops API returned HTTP ${sellerRes.status}`);
      }
      const sellerJson = await sellerRes.json() as any;
      return Array.isArray(sellerJson?.data?.shops) ? sellerJson.data.shops : [];
    };

    const [sellerResult, adminResult] = await Promise.allSettled([fetchFromSeller(), fetchFromAdmin()]);

    let rawShops: any[] = [];
    if (sellerResult.status === 'fulfilled' && sellerResult.value.length > 0) {
      rawShops = sellerResult.value;
    } else if (adminResult.status === 'fulfilled' && adminResult.value.length > 0) {
      rawShops = adminResult.value;
    } else if (sellerResult.status === 'rejected' && adminResult.status === 'rejected') {
      logger.error(
        {
          sellerErr: sellerResult.reason?.message,
          adminErr: adminResult.reason?.message,
        },
        '[applicationService] Both shop discovery upstreams failed',
      );
      throw new AppError(503, 'Unable to load eligible shops right now. Please try again shortly.');
    }

    if (sellerResult.status === 'rejected') {
      logger.warn({ err: sellerResult.reason?.message }, '[applicationService] Seller internal shops fetch error');
    }
    if (adminResult.status === 'rejected') {
      logger.warn({ err: adminResult.reason?.message }, '[applicationService] Admin API shops fetch fallback error');
    }

    const mapped: EligibleShop[] = rawShops
      .map((shop: any) => {
        const shop_id = String(shop.shop_id || shop.id || '');
        const seller_id = String(shop.seller_id || '');
        const shop_name = String(shop.shop_name || shop.name || 'Unnamed Shop');
        const rawType = String(shop.shop_type || shop.shopType || shop.spaceType || 'goods').toLowerCase();

        let shopType: 'goods' | 'services' | 'hybrid_seller' = 'goods';
        if (rawType.includes('hybrid')) {
          shopType = 'hybrid_seller';
        } else if (rawType.includes('service')) {
          shopType = 'services';
        }

        const sellerTypeLabel = String(
          shop.seller_type_label || (shopType === 'hybrid_seller' ? 'Hybrid Seller' : shopType === 'services' ? 'Services Seller' : 'Goods Seller')
        );
        const shopStatus = String(shop.shop_status || shop.shopStatus || shop.status || 'active');
        const city = shop.city || shop.address?.city || undefined;
        const state = shop.state || shop.address?.state || undefined;
        const address = shop.address?.street || shop.address?.address || undefined;
        const description = shop.description || shop.tagline || undefined;

        return {
          shop_id,
          seller_id,
          shop_name,
          shopType,
          sellerTypeLabel,
          shopStatus,
          city,
          state,
          address,
          description,
        };
      })
      .filter((s) => Boolean(s.shop_id && s.shopStatus === 'active'));

    const result =
      cacheKey === 'delivery-agent'
        ? mapped.filter((s) => s.shopType === 'goods' || s.shopType === 'hybrid_seller')
        : cacheKey === 'service-executor'
          ? mapped.filter((s) => s.shopType === 'services' || s.shopType === 'hybrid_seller')
          : mapped;

    if (mapped.length > 0) {
      setCachedShops('all', mapped);
      setCachedShops('delivery-agent', mapped.filter((s) => s.shopType === 'goods' || s.shopType === 'hybrid_seller'));
      setCachedShops('service-executor', mapped.filter((s) => s.shopType === 'services' || s.shopType === 'hybrid_seller'));
    }

    return result;
  },

  async submitDeliveryApplication(payload: DeliveryApplicationInput) {
    try {
      const document = await createApplication(DELIVERY_APPLICATIONS, 'delivery-agent', payload as unknown as Record<string, unknown>);
      return {
        applicationNumber: document.applicationId,
        status: document.status,
        role: document.role,
        shop_id: document.shop_id,
        shop_name: document.shop_name,
        reviewEta: '24-48 business hours',
        submittedAt: document.submittedAt,
      };
    } catch (err) {
      throw new AppError(500, 'Failed to submit delivery application', { error: String(err) });
    }
  },

  async submitServiceExecutorApplication(payload: ServiceExecutorApplicationInput) {
    try {
      const document = await createApplication(SERVICE_APPLICATIONS, 'service-executor', payload as unknown as Record<string, unknown>);
      return {
        applicationNumber: document.applicationId,
        status: document.status,
        role: document.role,
        shop_id: document.shop_id,
        shop_name: document.shop_name,
        reviewEta: '24-48 business hours',
        submittedAt: document.submittedAt,
      };
    } catch (err) {
      throw new AppError(500, 'Failed to submit service executor application', { error: String(err) });
    }
  },

  async getStatus(params: { applicationNumber?: string; identifier?: string }) {
    try {
      const identifier = String(params.applicationNumber || params.identifier || '').trim();
      if (!identifier) throw new AppError(400, 'applicationId or identifier is required');
      const db = getMongoDb();
      const filter = { $or: [{ applicationId: identifier }, { email: identifier }, { phone: identifier }] };
      const [delivery, service] = await Promise.all([
        db.collection(DELIVERY_APPLICATIONS).findOne(filter),
        db.collection(SERVICE_APPLICATIONS).findOne(filter),
      ]);
      const application = delivery || service;
      if (!application) throw new AppError(404, 'Application not found');

      const empId = application.employeeId;
      let mustChangePassword = application.mustChangePassword ?? false;
      let isTemporaryPassword = application.isTemporaryPassword ?? false;
      let tempPasswordUsed = application.tempPasswordUsed ?? false;

      if (empId) {
        const workerCol = application.role === 'delivery-agent' || delivery ? 'delivery_agents' : 'service_executors';
        const idKey = application.role === 'delivery-agent' || delivery ? 'delivery_id' : 'operator_id';
        const worker = await db.collection(workerCol).findOne(
          { $or: [{ employeeId: empId }, { [idKey]: empId }] },
          { projection: { mustChangePassword: 1, must_change_password: 1, tempPasswordUsed: 1 } },
        );
        if (worker) {
          if (worker.mustChangePassword === false || worker.must_change_password === false) {
            mustChangePassword = false;
            isTemporaryPassword = false;
          } else if (worker.mustChangePassword === true || worker.must_change_password === true) {
            mustChangePassword = true;
            isTemporaryPassword = true;
          }
          if (worker.tempPasswordUsed !== undefined) {
            tempPasswordUsed = Boolean(worker.tempPasswordUsed);
          }
        }
      }

      return {
        applicationNumber: String(application.applicationId || application.applicationNumber || ''),
        role: String(application.role || ''),
        fullName: String(application.fullName || ''),
        phone: String(application.phone || ''),
        email: String(application.email || ''),
        shop_id: String(application.shop_id || application.draft?.shop_id || ''),
        shop_name: String(application.shop_name || application.draft?.shop_name || ''),
        status: String(application.status || 'pending'),
        employeeId: application.employeeId ?? null,
        activatedAt: application.activatedAt ?? null,
        temporaryPassword: null,
        mustChangePassword: Boolean(mustChangePassword),
        isTemporaryPassword: Boolean(isTemporaryPassword),
        tempPasswordUsed: Boolean(tempPasswordUsed),
        rejectedReason: application.rejectionReason ?? application.rejectedReason ?? null,
        logs: Array.isArray(application.logs) ? application.logs : [],
      };
    } catch (err) {
      if (err instanceof AppError) throw err;
      throw new AppError(500, 'Failed to fetch application status', { error: String(err) });
    }
  },

  getDocuments(_applicationNumber: string) {
    return [] as ApplicationDocument[];
  },
};