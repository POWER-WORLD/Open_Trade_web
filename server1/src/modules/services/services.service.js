import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { AppError } from '../../shared/base/AppError.js';
import { Service } from './services.model.js';
import { SellerShop } from '../account/entities/SellerShopEntity.js';
import { PricePoliciesManagement } from '../pricePoliciesManagement/pricePoliciesManagement.model.js';
import { createServiceId } from '../../shared/utils/idGenerator.js';
import { dispatchSyncEvent } from '../../shared/utils/eventDispatcher.js';
import { escapeRegex } from '../../shared/utils/regexHelper.js';
import { buildPaginationMeta, parsePaginationParams } from '../../utils/apiHelpers.js';
import { delByPrefix, delCached, withCache } from '../../utils/cacheService.js';
import {
  normalizeQueryTaxonomyFilter,
  normalizeRequiredCategories,
  normalizeSubcategories
} from '../../shared/utils/taxonomyHelper.js';

const normalizeText = (value) => (typeof value === 'string' ? value.trim() : '');

const mapServiceForResponse = (serviceLike) => {
  const source = typeof serviceLike?.toObject === 'function' ? serviceLike.toObject() : serviceLike;
  if (!source) return source;
  return {
    ...source,
    categories: normalizeRequiredCategories(source.categories),
    subcategories: normalizeSubcategories(source.subcategories)
  };
};

const buildIdentifierFilter = (service_id) => {
  if (mongoose.Types.ObjectId.isValid(service_id)) {
    return {
      $or: [
        { _id: service_id },
        { service_id }
      ]
    };
  }

  return { service_id };
};

const ensureProviderActive = async (provider_id, seller_id) => {
  const shop = await SellerShop.findOne({
    $or: [{ shop_id: provider_id }, { seller_id: provider_id }, ...(seller_id ? [{ seller_id }] : [])]
  })
    .select('shop_status')
    .lean();
  if (shop && ['inactive', 'deactivated', 'suspended', 'banned', 'blocked'].includes(String(shop.shop_status || '').toLowerCase())) {
    throw new AppError(403, 'Your seller account or service provider profile is currently deactivated/suspended. Service operations are restricted.');
  }
};

async function invalidateServiceCaches(provider_id, seller_id) {
  await Promise.allSettled([
    delByPrefix(`seller1:v1:services:shop:${provider_id}:`),
    delByPrefix(`seller1:v1:price-policies:shop:${provider_id}:`),
    seller_id
      ? delCached(`seller1:v1:dashboard:seller:${seller_id}`)
      : delByPrefix('seller1:v1:dashboard:seller:')
  ]);
}

export class ServicesService {
  async addService({ provider_id, payload }) {
    if (!provider_id) {
      throw new AppError(400, 'provider_id is required');
    }

    await ensureProviderActive(provider_id, payload.seller_id);

    let service = null;

    for (let attempt = 0; attempt < 4; attempt += 1) {
      try {
        const {
          service_name = '',
          service_description = '',
          categories = ['general'],
          subcategories = [],
          service_price = 99,
          service_images = [],
          service_status = 'active',
          service_visibility = 'public',
          location = '',
          attributes = {}
        } = payload;

        const slugify = (text) =>
          String(text || '')
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '') || 'service';
        const serviceIdVal = createServiceId();
        const serviceSlugVal = `${slugify(service_name)}-${serviceIdVal.slice(-6)}`;

        service = await Service.create({
          service_id: serviceIdVal,
          service_slug: serviceSlugVal,
          provider_id,
          shop_id: provider_id,
          seller_id: payload.seller_id || null,
          service_name,
          service_description,
          categories: normalizeRequiredCategories(categories),
          subcategories: normalizeSubcategories(subcategories),
          service_price: Number(service_price),
          service_images: Array.isArray(service_images) ? service_images : [],
          service_status,
          service_visibility,
          location,
          attributes: typeof attributes === 'object' ? attributes : {}
        });
        break;
      } catch (error) {
        if (error?.code === 11000 && attempt < 3) {
          continue;
        }

        throw error;
      }
    }

    const resolvedServicePrice = Number(service.service_price ?? payload.service_price ?? 99);
    await PricePoliciesManagement.create({
      shop_id: provider_id,
      shopId: provider_id,
      service_id: service.service_id,
      serviceId: service.service_id,
      pricing: {
        currency: 'INR',
        listPrice: resolvedServicePrice,
        salePrice: resolvedServicePrice,
        taxRate: 0,
        advancePaymentPercent: 0,
        billingCycle: 'one_time'
      },
      policies: {
        cancellationWindowHours: 0,
        cancellationFeeType: 'none',
        cancellationFeeValue: 0,
        rescheduleAllowed: true,
        rescheduleWindowHours: 0,
        refundPolicyText: '',
        termsAndConditions: ''
      },
      packages: [],
      status: 'active',
      updated_by: payload.seller_id || ''
    });

    await invalidateServiceCaches(provider_id, payload.seller_id);
    await dispatchSyncEvent('ServiceCreated', service.service_id);

    return {
      message: 'Service added successfully',
      service: mapServiceForResponse(service)
    };
  }

  async getServices({ seller_id, provider_id, filters = {} }) {
    if (!provider_id) {
      throw new AppError(400, 'provider_id is required');
    }

    const categoriesFilter = normalizeQueryTaxonomyFilter(filters?.categories);
    const subcategoriesFilter = normalizeQueryTaxonomyFilter(filters?.subcategories);
    const pagination = parsePaginationParams(filters, { defaultLimit: 20, maxLimit: 100 });
    const filterHash = crypto
      .createHash('sha1')
      .update(JSON.stringify({
        status: filters?.status || '',
        categories: categoriesFilter,
        subcategories: subcategoriesFilter,
        search: filters?.search || '',
        page: pagination.enabled ? pagination.page : 0,
        limit: pagination.enabled ? pagination.limit : 0
      }))
      .digest('hex')
      .slice(0, 12);

    const fetcher = async () => {
      const andFilters = [{ provider_id }];

      if (filters?.status) andFilters.push({ service_status: filters.status });
      if (categoriesFilter.length > 0) andFilters.push({ categories: { $in: categoriesFilter } });
      if (subcategoriesFilter.length > 0) andFilters.push({ subcategories: { $in: subcategoriesFilter } });

      if (filters?.search) {
        const escaped = escapeRegex(filters.search);
        andFilters.push({
          $or: [
            { service_id: { $regex: escaped, $options: 'i' } },
            { service_name: { $regex: escaped, $options: 'i' } },
            { service_description: { $regex: escaped, $options: 'i' } }
          ]
        });
      }

      const query = andFilters.length === 1 ? andFilters[0] : { $and: andFilters };

      const pipeline = [
        { $match: query },
        { $sort: { createdAt: -1 } }
      ];

      if (pagination.enabled) {
        pipeline.push({ $skip: pagination.skip }, { $limit: pagination.limit });
      }

      pipeline.push(
        {
          $lookup: {
            from: 'price_policies_management',
            localField: 'service_id',
            foreignField: 'service_id',
            as: 'pricePolicies'
          }
        },
        {
          $addFields: {
            pricing: { $arrayElemAt: ['$pricePolicies.pricing', 0] },
            policies: { $arrayElemAt: ['$pricePolicies.policies', 0] },
            packages: { $arrayElemAt: ['$pricePolicies.packages', 0] }
          }
        },
        { $project: { pricePolicies: 0 } }
      );

      const [rawServices, total] = await Promise.all([
        Service.aggregate(pipeline),
        pagination.enabled ? Service.countDocuments(query) : Promise.resolve(null)
      ]);
      const services = rawServices.map((item) => mapServiceForResponse(item));

      if (pagination.enabled) {
        return {
          services,
          total,
          pagination: buildPaginationMeta({ page: pagination.page, limit: pagination.limit, total })
        };
      }

      return {
        services,
        total: services.length
      };
    };

    if (filters?.search) {
      return fetcher();
    }

    return withCache(`seller1:v1:services:shop:${provider_id}:h:${filterHash}`, 30, fetcher);
  }

  async getSingleService({ seller_id, provider_id, service_id }) {
    if (!provider_id) {
      throw new AppError(400, 'provider_id is required');
    }

    const resolvedService = await Service.findOne({
      provider_id,
      ...buildIdentifierFilter(service_id)
    });

    if (!resolvedService) {
      throw new AppError(404, 'Service not found');
    }

    if (!normalizeText(resolvedService.service_id)) {
      resolvedService.service_id = createServiceId();
      await resolvedService.save();
    }

    const pricePolicy = await PricePoliciesManagement.findOne({ service_id: resolvedService.service_id }).lean();
    const serviceObj = mapServiceForResponse(resolvedService);

    if (pricePolicy) {
      serviceObj.pricing = pricePolicy.pricing;
      serviceObj.policies = pricePolicy.policies;
      serviceObj.packages = pricePolicy.packages;
    }
    return { service: serviceObj };
  }

  async updateService({ seller_id, provider_id, service_id, payload }) {
    if (!provider_id) {
      throw new AppError(400, 'provider_id is required');
    }

    const [, resolvedService] = await Promise.all([
      ensureProviderActive(provider_id, seller_id),
      Service.findOne({
        provider_id,
        ...buildIdentifierFilter(service_id)
      })
    ]);

    if (!resolvedService) {
      throw new AppError(404, 'Service not found');
    }

    const {
      service_name,
      service_description,
      categories,
      subcategories,
      service_price,
      service_images,
      service_status,
      service_visibility,
      location,
      attributes
    } = payload;

    if (service_name !== undefined) resolvedService.service_name = service_name;
    if (service_description !== undefined) resolvedService.service_description = service_description;
    if (categories !== undefined) resolvedService.categories = normalizeRequiredCategories(categories);
    if (subcategories !== undefined) resolvedService.subcategories = normalizeSubcategories(subcategories);
    if (service_price !== undefined) resolvedService.service_price = Number(service_price);
    if (service_images !== undefined) resolvedService.service_images = Array.isArray(service_images) ? service_images : [];
    if (service_status !== undefined) resolvedService.service_status = service_status;
    if (service_visibility !== undefined) resolvedService.service_visibility = service_visibility;
    if (location !== undefined) resolvedService.location = location;
    if (attributes !== undefined) resolvedService.attributes = attributes;
    if (!resolvedService.service_id) resolvedService.service_id = createServiceId();

    await resolvedService.save();
    await invalidateServiceCaches(provider_id, seller_id);
    dispatchSyncEvent('ServiceUpdated', resolvedService.service_id);

    return {
      message: 'Service updated successfully',
      service: mapServiceForResponse(resolvedService)
    };
  }

  async deleteService({ seller_id, provider_id, service_id }) {
    if (!provider_id) {
      throw new AppError(400, 'provider_id is required');
    }

    await ensureProviderActive(provider_id, seller_id);

    const service = await Service.findOneAndDelete({
      provider_id,
      ...buildIdentifierFilter(service_id)
    }).lean();

    if (!service) {
      throw new AppError(404, 'Service not found');
    }

    await invalidateServiceCaches(provider_id, seller_id);
    dispatchSyncEvent('ServiceDeleted', service.service_id || service_id);

    return {
      message: 'Service deleted successfully'
    };
  }

  async changeServiceStatus({ seller_id, provider_id, service_id, service_status }) {
    if (!provider_id) {
      throw new AppError(400, 'provider_id is required');
    }

    const [, resolvedService] = await Promise.all([
      ensureProviderActive(provider_id, seller_id),
      Service.findOne({
        provider_id,
        ...buildIdentifierFilter(service_id)
      })
    ]);

    if (!resolvedService) {
      throw new AppError(404, 'Service not found');
    }

    resolvedService.service_status = service_status;
    if (!resolvedService.service_id) {
      resolvedService.service_id = createServiceId();
    }
    await resolvedService.save();
    await invalidateServiceCaches(provider_id, seller_id);
    dispatchSyncEvent('ServiceUpdated', resolvedService.service_id || service_id);

    return {
      message: 'Service status updated successfully',
      service: resolvedService
    };
  }
}
