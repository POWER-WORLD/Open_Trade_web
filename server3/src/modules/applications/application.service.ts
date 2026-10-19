import { AppError } from '../../utils/appError';
import { getMongoDb } from '../../database/mongodb';
import { rawEnv } from '../../config/env';
import type { DeliveryApplicationInput, ServiceExecutorApplicationInput, UploadManifestInput } from './application.schema';

type ApplicationDocument = UploadManifestInput;

const DELIVERY_APPLICATIONS = 'delivery_agent_applications';
const SERVICE_APPLICATIONS = 'service_executor_applications';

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
  const document = {
    applicationId,
    role,
    fullName: clean(body.fullName),
    phone: clean(body.phone),
    email: clean(body.email),
    shop_id: clean(body.shop_id),
    shop_name: clean(body.shop_name),
    seller_id: clean(body.seller_id),
    address_line_1: clean(body.address_line_1),
    city: clean(body.city),
    state: clean(body.state),
    country: clean(body.country),
    address_pin_code: clean(body.address_pin_code),
    status: 'pending',
    submittedAt: now,
    updatedAt: now,
    uploads: Array.isArray(body.uploads) ? body.uploads : [],
    draft: body,
  };

  await collection.updateOne({ applicationId }, { $set: document }, { upsert: true });
  return document;
}

export const applicationService = {
  async getEligibleShops(role?: string): Promise<EligibleShop[]> {
    try {
      let rawShops: any[] = [];
      try {
        const response = await fetch(`${rawEnv.ADMIN_API_URL}/shops`, {
          headers: {
            'x-admin-secret': rawEnv.ADMIN_SECRET_KEY,
            'Content-Type': 'application/json',
          },
        });
        if (response.ok) {
          const json = await response.json() as any;
          rawShops = Array.isArray(json?.users) ? json.users : Array.isArray(json?.shops) ? json.shops : [];
        }
      } catch (adminErr) {
        console.warn('[applicationService] Admin API shops fetch fallback:', adminErr);
      }

      if (rawShops.length === 0) {
        try {
          const sellerRes = await fetch(`${rawEnv.SELLER_BACKEND_URL}/api/internal/shops`, {
            headers: {
              'x-internal-service-key': rawEnv.SELLER_INTERNAL_API_KEY,
              'Content-Type': 'application/json',
            },
          });
          if (sellerRes.ok) {
            const sellerJson = await sellerRes.json() as any;
            rawShops = Array.isArray(sellerJson?.data?.shops) ? sellerJson.data.shops : [];
          }
        } catch (sellerErr) {
          console.warn('[applicationService] Seller internal shops fetch error:', sellerErr);
        }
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

      if (role === 'delivery-agent') {
        return mapped.filter((s) => s.shopType === 'goods' || s.shopType === 'hybrid_seller');
      }
      if (role === 'service-executor') {
        return mapped.filter((s) => s.shopType === 'services' || s.shopType === 'hybrid_seller');
      }

      return mapped;
    } catch (err) {
      console.error('[applicationService] getEligibleShops error:', err);
      return [];
    }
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
      const delivery = await getMongoDb().collection(DELIVERY_APPLICATIONS).findOne({ $or: [{ applicationId: identifier }, { email: identifier }, { phone: identifier }] });
      const service = await getMongoDb().collection(SERVICE_APPLICATIONS).findOne({ $or: [{ applicationId: identifier }, { email: identifier }, { phone: identifier }] });
      const application = delivery || service;
      if (!application) throw new AppError(404, 'Application not found');

      const empId = application.employeeId;
      let mustChangePassword = application.mustChangePassword ?? (Boolean(application.temporaryPassword));
      let isTemporaryPassword = application.isTemporaryPassword ?? Boolean(application.temporaryPassword);

      if (empId) {
        const workerCol = application.role === 'delivery-agent' || delivery ? 'delivery_agents' : 'service_executors';
        const idKey = application.role === 'delivery-agent' || delivery ? 'delivery_id' : 'operator_id';
        const worker = await getMongoDb().collection(workerCol).findOne({
          $or: [{ employeeId: empId }, { [idKey]: empId }]
        });
        if (worker && worker.mustChangePassword === false) {
          mustChangePassword = false;
          isTemporaryPassword = false;
        }
      }

      const activeTempPassword = mustChangePassword ? (application.temporaryPassword ?? null) : null;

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
        temporaryPassword: activeTempPassword,
        mustChangePassword: Boolean(mustChangePassword),
        isTemporaryPassword: Boolean(isTemporaryPassword),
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