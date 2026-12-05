import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { AppError } from '../../shared/base/AppError.js';
import { Service } from '../services/services.model.js';
import { PricePoliciesManagement } from './pricePoliciesManagement.model.js';
import { dispatchSyncEvent } from '../../shared/utils/eventDispatcher.js';
import { escapeRegex } from '../../shared/utils/regexHelper.js';
import { buildPaginationMeta, parsePaginationParams } from '../../utils/apiHelpers.js';
import { delByPrefix, delCached, withCache } from '../../utils/cacheService.js';
import {
  normalizeRequiredCategories,
  normalizeSubcategories
} from '../../shared/utils/taxonomyHelper.js';

const toNumber = (value, fallback = 0) => {
  const next = Number(value);
  return Number.isFinite(next) ? next : fallback;
};

const clampNumber = (value, min = 0, fallback = 0) => {
  const numeric = toNumber(value, fallback);
  return numeric < min ? min : numeric;
};

const normalizeText = (value, fallback = '') => {
  const normalized = String(value ?? fallback).trim();
  return normalized;
};

const sanitizeCurrency = (value) => {
  const normalized = normalizeText(value, 'INR').toUpperCase();
  return normalized || 'INR';
};

const normalizePricing = (payload = {}, existing = {}) => ({
  currency: sanitizeCurrency(payload.currency ?? existing.currency ?? 'INR'),
  listPrice: clampNumber(payload.listPrice ?? existing.listPrice, 0, 0),
  salePrice: clampNumber(payload.salePrice ?? existing.salePrice, 0, 0),
  taxRate: clampNumber(payload.taxRate ?? existing.taxRate, 0, 0),
  advancePaymentPercent: clampNumber(payload.advancePaymentPercent ?? existing.advancePaymentPercent, 0, 0),
  billingCycle: ['one_time', 'hourly', 'daily', 'weekly', 'monthly', 'yearly'].includes(payload.billingCycle)
    ? payload.billingCycle
    : existing.billingCycle || 'one_time'
});

const normalizePolicies = (payload = {}, existing = {}) => ({
  cancellationWindowHours: clampNumber(
    payload.cancellationWindowHours ?? existing.cancellationWindowHours,
    0,
    0
  ),
  cancellationFeeType: ['none', 'percentage', 'flat'].includes(payload.cancellationFeeType)
    ? payload.cancellationFeeType
    : existing.cancellationFeeType || 'none',
  cancellationFeeValue: clampNumber(payload.cancellationFeeValue ?? existing.cancellationFeeValue, 0, 0),
  rescheduleAllowed:
    typeof payload.rescheduleAllowed === 'boolean'
      ? payload.rescheduleAllowed
      : Boolean(existing.rescheduleAllowed ?? true),
  rescheduleWindowHours: clampNumber(payload.rescheduleWindowHours ?? existing.rescheduleWindowHours, 0, 0),
  refundPolicyText: normalizeText(payload.refundPolicyText ?? existing.refundPolicyText, ''),
  termsAndConditions: normalizeText(payload.termsAndConditions ?? existing.termsAndConditions, '')
});

const normalizePackages = (packages, existing = []) => {
  const source = Array.isArray(packages) ? packages : existing;

  return source.map((item) => ({
    package_name: normalizeText(item?.package_name, ''),
    description: normalizeText(item?.description, ''),
    price: clampNumber(item?.price, 0, 0),
    duration_days: Math.trunc(clampNumber(item?.duration_days, 0, 0)),
    max_bookings: Math.trunc(clampNumber(item?.max_bookings, 0, 0)),
    is_active: typeof item?.is_active === 'boolean' ? item?.is_active : true
  }));
};

const buildIdentifierFilter = (service_id) => {
  if (mongoose.Types.ObjectId.isValid(service_id)) {
    return {
      $or: [{ _id: service_id }, { service_id }]
    };
  }

  return { service_id };
};

const buildRow = (service, record) => {
  const pricing = normalizePricing(record?.pricing, {
    listPrice: service?.service_price,
    salePrice: service?.service_price
  });

  const policies = normalizePolicies(record?.policies);
  const packages = normalizePackages(record?.packages);

  return {
    service_id: service?.service_id || String(service?._id || ''),
    service_name: service?.service_name || '',
    service_status: service?.service_status || 'inactive',
    categories: normalizeRequiredCategories(service?.categories),
    subcategories: normalizeSubcategories(service?.subcategories),
    location: service?.location || '',
    pricing,
    policies,
    packages,
    packages_count: packages.length,
    status: record?.status || service?.service_status || 'active',
    updated_by: record?.updated_by || '',
    updated_at: record?.updatedAt || service?.updatedAt,
    created_at: record?.createdAt || service?.createdAt
  };
};

export class PricePoliciesManagementService {
  async getRows({ shop_id, filters = {} }) {
    if (!shop_id) {
      throw new AppError(400, 'shop_id is required');
    }

    const search = normalizeText(filters.search);
    const statusFilter = normalizeText(filters.status);
    const pagination = parsePaginationParams(filters, { defaultLimit: 20, maxLimit: 100 });
    const filterHash = crypto
      .createHash('sha1')
      .update(JSON.stringify({
        search,
        status: statusFilter,
        page: pagination.enabled ? pagination.page : 0,
        limit: pagination.enabled ? pagination.limit : 0
      }))
      .digest('hex')
      .slice(0, 12);

    const fetcher = async () => {
      const serviceQuery = { provider_id: shop_id };
      if (search) {
        const escaped = escapeRegex(search);
        serviceQuery.$or = [
          { service_id: { $regex: escaped, $options: 'i' } },
          { service_name: { $regex: escaped, $options: 'i' } },
          { categories: { $regex: escaped, $options: 'i' } }
        ];
      }

      const canDbPaginate = pagination.enabled && !statusFilter;
      let servicesQuery = Service.find(serviceQuery)
        .select('service_id service_name service_status categories subcategories location service_price updatedAt createdAt')
        .sort({ updatedAt: -1 });

      if (canDbPaginate) {
        servicesQuery = servicesQuery.skip(pagination.skip).limit(pagination.limit);
      }

      const [services, dbTotal] = await Promise.all([
        servicesQuery.lean(),
        canDbPaginate ? Service.countDocuments(serviceQuery) : Promise.resolve(null)
      ]);

      const service_ids = services.map((item) => item.service_id || String(item._id || '')).filter(Boolean);

      const records = service_ids.length
        ? await PricePoliciesManagement.find({ shop_id, service_id: { $in: service_ids } }).lean()
        : [];

      const recordMap = new Map(records.map((item) => [item.service_id, item]));

      let rows = services.map((service) => {
        const service_id = service.service_id || String(service._id || '');
        return buildRow(service, recordMap.get(service_id));
      });

      if (statusFilter) {
        rows = rows.filter((row) => row.status === statusFilter);
      }

      if (pagination.enabled) {
        const total = canDbPaginate ? dbTotal : rows.length;
        const pagedRows = canDbPaginate ? rows : rows.slice(pagination.skip, pagination.skip + pagination.limit);
        return {
          rows: pagedRows,
          total,
          pagination: buildPaginationMeta({ page: pagination.page, limit: pagination.limit, total })
        };
      }

      return {
        rows,
        total: rows.length
      };
    };

    if (search) {
      return fetcher();
    }

    return withCache(`seller1:v1:price-policies:shop:${shop_id}:h:${filterHash}`, 30, fetcher);
  }

  async upsertByServiceId({ shop_id, seller_id, service_id, payload = {} }) {
    if (!shop_id) {
      throw new AppError(400, 'shop_id is required');
    }

    const normalized_service_id = normalizeText(service_id);
    if (!normalized_service_id) {
      throw new AppError(400, 'service_id is required');
    }

    const [service, prefetchedRecord] = await Promise.all([
      Service.findOne({
        provider_id: shop_id,
        ...buildIdentifierFilter(normalized_service_id)
      })
        .select('service_id service_name service_status categories subcategories location service_price updatedAt createdAt')
        .lean(),
      PricePoliciesManagement.findOne({
        shop_id,
        service_id: normalized_service_id
      }).lean()
    ]);

    if (!service) {
      throw new AppError(404, 'Service not found for this shop');
    }

    const resolved_service_id = service.service_id || String(service._id || normalized_service_id);

    const existingRecord =
      prefetchedRecord ||
      (resolved_service_id !== normalized_service_id
        ? await PricePoliciesManagement.findOne({
            shop_id,
            service_id: resolved_service_id
          }).lean()
        : null);

    const pricing = normalizePricing(
      payload.pricing,
      existingRecord?.pricing || { listPrice: service.service_price, salePrice: service.service_price }
    );
    const policies = normalizePolicies(payload.policies, existingRecord?.policies);
    const packages = normalizePackages(payload.packages, existingRecord?.packages);

    const nextStatus = ['active', 'inactive', 'draft'].includes(payload.status)
      ? payload.status
      : existingRecord?.status || service.service_status || 'active';

    const updatedRecord = await PricePoliciesManagement.findOneAndUpdate(
      { shop_id, service_id: resolved_service_id },
      {
        $set: {
          pricing,
          policies,
          packages,
          status: nextStatus,
          updated_by: normalizeText(seller_id)
        }
      },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    ).lean();

    await Promise.allSettled([
      delByPrefix(`seller1:v1:price-policies:shop:${shop_id}:`),
      delByPrefix(`seller1:v1:services:shop:${shop_id}:`),
      seller_id ? delCached(`seller1:v1:dashboard:seller:${seller_id}`) : Promise.resolve()
    ]);

    dispatchSyncEvent('ServiceUpdated', resolved_service_id);

    return {
      message: 'Price and policies updated successfully',
      row: buildRow(service, updatedRecord)
    };
  }
}
