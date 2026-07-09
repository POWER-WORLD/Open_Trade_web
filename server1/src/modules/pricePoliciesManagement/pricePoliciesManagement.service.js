import mongoose from 'mongoose';
import { AppError } from '../../shared/base/AppError.js';
import { Service } from '../services/services.model.js';
import { PricePoliciesManagement } from './pricePoliciesManagement.model.js';
import { dispatchSyncEvent } from '../../shared/utils/eventDispatcher.js';
import { escapeRegex } from '../../shared/utils/regexHelper.js';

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
    packageName: normalizeText(item?.packageName, ''),
    description: normalizeText(item?.description, ''),
    price: clampNumber(item?.price, 0, 0),
    durationDays: Math.trunc(clampNumber(item?.durationDays, 0, 0)),
    maxBookings: Math.trunc(clampNumber(item?.maxBookings, 0, 0)),
    isActive: typeof item?.isActive === 'boolean' ? item.isActive : true
  }));
};

const buildIdentifierFilter = (serviceId) => {
  if (mongoose.Types.ObjectId.isValid(serviceId)) {
    return {
      $or: [{ _id: serviceId }, { service_id: serviceId }]
    };
  }

  return { service_id: serviceId };
};

const buildRow = (service, record) => {
  const pricing = normalizePricing(record?.pricing, {
    listPrice: service?.price,
    salePrice: service?.price
  });

  const policies = normalizePolicies(record?.policies);
  const packages = normalizePackages(record?.packages);

  return {
    serviceId: service?.service_id || String(service?._id || ''),
    serviceName: service?.serviceName || '',
    serviceStatus: service?.status || 'inactive',
    category: service?.category || '',
    subcategory: service?.subcategory || '',
    location: service?.location || '',
    pricing,
    policies,
    packages,
    packagesCount: packages.length,
    status: record?.status || service?.status || 'active',
    updatedBy: record?.updatedBy || '',
    updatedAt: record?.updatedAt || service?.updatedAt,
    createdAt: record?.createdAt || service?.createdAt
  };
};

export class PricePoliciesManagementService {
  async getRows({ shopId, filters = {} }) {
    if (!shopId) {
      throw new AppError(400, 'shopId is required');
    }

    const search = normalizeText(filters.search);
    const statusFilter = normalizeText(filters.status);

    const serviceQuery = { shopId };
    if (search) {
      const escaped = escapeRegex(search);
      serviceQuery.$or = [
        { service_id: { $regex: escaped, $options: 'i' } },
        { serviceName: { $regex: escaped, $options: 'i' } },
        { category: { $regex: escaped, $options: 'i' } }
      ];
    }

    const services = await Service.find(serviceQuery)
      .select('service_id serviceName status category subcategory location price updatedAt createdAt')
      .sort({ updatedAt: -1 })
      .lean();

    const serviceIds = services.map((item) => item.service_id || String(item._id || '')).filter(Boolean);

    const records = serviceIds.length
      ? await PricePoliciesManagement.find({ shopId, serviceId: { $in: serviceIds } }).lean()
      : [];

    const recordMap = new Map(records.map((item) => [item.serviceId, item]));

    let rows = services.map((service) => {
      const serviceId = service.service_id || String(service._id || '');
      return buildRow(service, recordMap.get(serviceId));
    });

    if (statusFilter) {
      rows = rows.filter((row) => row.status === statusFilter);
    }

    return {
      rows,
      total: rows.length
    };
  }

  async upsertByServiceId({ shopId, sellerId, serviceId, payload = {} }) {
    if (!shopId) {
      throw new AppError(400, 'shopId is required');
    }

    const normalizedServiceId = normalizeText(serviceId);
    if (!normalizedServiceId) {
      throw new AppError(400, 'serviceId is required');
    }

    const service = await Service.findOne({
      shopId,
      ...buildIdentifierFilter(normalizedServiceId)
    }).lean();

    if (!service) {
      throw new AppError(404, 'Service not found for this shop');
    }

    const resolvedServiceId = service.service_id || String(service._id || normalizedServiceId);

    const existingRecord = await PricePoliciesManagement.findOne({
      shopId,
      serviceId: resolvedServiceId
    }).lean();

    const pricing = normalizePricing(payload.pricing, existingRecord?.pricing || { listPrice: service.price, salePrice: service.price });
    const policies = normalizePolicies(payload.policies, existingRecord?.policies);
    const packages = normalizePackages(payload.packages, existingRecord?.packages);

    const nextStatus = ['active', 'inactive', 'draft'].includes(payload.status)
      ? payload.status
      : existingRecord?.status || service.status || 'active';

    const updatedRecord = await PricePoliciesManagement.findOneAndUpdate(
      { shopId, serviceId: resolvedServiceId },
      {
        $set: {
          pricing,
          policies,
          packages,
          status: nextStatus,
          updatedBy: normalizeText(sellerId)
        }
      },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    ).lean();

    dispatchSyncEvent('ServiceUpdated', resolvedServiceId);

    return {
      message: 'Price and policies updated successfully',
      row: buildRow(service, updatedRecord)
    };
  }
}
