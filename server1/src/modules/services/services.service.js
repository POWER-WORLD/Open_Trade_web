import mongoose from 'mongoose';
import { AppError } from '../../shared/base/AppError.js';
import { Service } from './services.model.js';
import { SellerShop } from '../account/entities/SellerShopEntity.js';
import { PricePoliciesManagement } from '../pricePoliciesManagement/pricePoliciesManagement.model.js';
import { createServiceId } from '../../shared/utils/idGenerator.js';
import { dispatchSyncEvent } from '../../shared/utils/eventDispatcher.js';
import { escapeRegex } from '../../shared/utils/regexHelper.js';

const normalizeText = (value) => (typeof value === 'string' ? value.trim() : '');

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

const ensureServiceId = (serviceLike = {}) => {
  const current_service_id = normalizeText(serviceLike.service_id);
  return current_service_id || createServiceId();
};

const migrateLegacyServiceDocument = async ({ serviceDocument, provider_id }) => {
  if (!serviceDocument?._id || !provider_id) {
    return;
  }

  let next_service_id = ensureServiceId(serviceDocument);

  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      await Service.collection.updateOne(
        { _id: serviceDocument._id },
        {
          $set: {
            provider_id,
            service_id: next_service_id
          },
          $unset: {
            shopId: '',
            sellerId: '',
            serviceName: '',
            description: '',
            category: '',
            subcategory: '',
            price: '',
            images: '',
            status: '',
            slug: '',
            visibility: ''
          }
        }
      );

      return;
    } catch (error) {
      if (error?.code === 11000 && attempt < 3) {
        next_service_id = createServiceId();
        continue;
      }

      throw error;
    }
  }
};

const ensureProviderActive = async (provider_id, seller_id) => {
  const shop = await SellerShop.findOne({
    $or: [{ shop_id: provider_id }, { shopId: provider_id }, { seller_id: provider_id }, { sellerId: provider_id }, { seller_id }]
  }).lean();
  if (shop && ['inactive', 'deactivated', 'suspended', 'banned', 'blocked'].includes(String(shop.shop_status || shop.status || '').toLowerCase())) {
    throw new AppError(403, 'Your seller account or service provider profile is currently deactivated/suspended. Service operations are restricted.');
  }
};

export class ServicesService {
  async addService({ provider_id, payload }) {
    if (!provider_id) {
      throw new AppError(400, 'provider_id is required');
    }

    await ensureProviderActive(provider_id);

    let service = null;

    for (let attempt = 0; attempt < 4; attempt += 1) {
      try {
        const {
          service_name = '',
          service_description = '',
          service_category_id = 'general',
          service_subcategory_id = 'general',
          service_price = 99,
          service_images = [],
          service_status = 'active',
          service_visibility = 'public',
          location = '',
          attributes = {}
        } = payload;

        service = await Service.create({
          service_id: createServiceId(),
          provider_id,
          seller_id: payload.seller_id || null,
          service_name,
          service_description,
          service_category_id,
          service_subcategory_id,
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

    // Automatically create a default price policy so that the service is valid in the marketplace
    await PricePoliciesManagement.create({
      shopId: provider_id,
      serviceId: service.service_id,
      pricing: {
        currency: 'INR',
        listPrice: 99,
        salePrice: 99,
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
      updatedBy: ''
    });

    dispatchSyncEvent('ServiceCreated', service.service_id);

    return {
      message: 'Service added successfully',
      service
    };
  }

  async getServices({ seller_id, provider_id, filters }) {
    if (!provider_id) {
      throw new AppError(400, 'provider_id is required');
    }

    if (seller_id) {
      const legacyServices = await Service.collection
        .find({ shopId: { $exists: true }, sellerId: seller_id, provider_id: { $exists: false } })
        .toArray();

      await Promise.all(
        legacyServices.map((item) => migrateLegacyServiceDocument({ serviceDocument: item, provider_id }))
      );
    }

    const andFilters = [{ provider_id }];

    if (filters?.status) andFilters.push({ service_status: filters.status });
    if (filters?.category) andFilters.push({ service_category_id: filters.category });
    if (filters?.subcategory) andFilters.push({ service_subcategory_id: filters.subcategory });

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

    const services = await Service.aggregate([
      { $match: query },
      { $sort: { createdAt: -1 } },
      {
        $lookup: {
          from: 'price_policies_management',
          localField: 'service_id',
          foreignField: 'serviceId',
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
    ]);

    const missingServiceIds = services.filter((item) => !normalizeText(item.service_id));
    if (missingServiceIds.length > 0) {
      await Promise.all(
        missingServiceIds.map((item) => migrateLegacyServiceDocument({ serviceDocument: item, provider_id }))
      );

      const refreshedServices = await Service.aggregate([
        { $match: query },
        { $sort: { createdAt: -1 } },
        {
          $lookup: {
            from: 'price_policies_management',
            localField: 'service_id',
            foreignField: 'serviceId',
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
      ]);
      return {
        services: refreshedServices,
        total: refreshedServices.length
      };
    }

    return {
      services,
      total: services.length
    };
  }

  async getSingleService({ seller_id, provider_id, service_id }) {
    if (!provider_id) {
      throw new AppError(400, 'provider_id is required');
    }

    const service = await Service.findOne({
      provider_id,
      ...buildIdentifierFilter(service_id)
    });

    if (!service && seller_id) {
      const legacyService = await Service.collection.findOne({
        sellerId: seller_id,
        ...buildIdentifierFilter(service_id)
      });

      if (legacyService) {
        await migrateLegacyServiceDocument({ serviceDocument: legacyService, provider_id });
      }
    }

    const resolvedService = service || await Service.findOne({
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

    const pricePolicy = await PricePoliciesManagement.findOne({ serviceId: resolvedService.service_id });
    const serviceObj = typeof resolvedService.toObject === 'function' ? resolvedService.toObject() : resolvedService;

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

    await ensureProviderActive(provider_id, seller_id);

    const service = await Service.findOne({
      provider_id,
      ...buildIdentifierFilter(service_id)
    });

    if (!service && seller_id) {
      const legacyService = await Service.collection.findOne({
        sellerId: seller_id,
        ...buildIdentifierFilter(service_id)
      });

      if (legacyService) {
        await migrateLegacyServiceDocument({ serviceDocument: legacyService, provider_id });
      }
    }

    const resolvedService = service || await Service.findOne({
      provider_id,
      ...buildIdentifierFilter(service_id)
    });

    if (!resolvedService) {
      throw new AppError(404, 'Service not found');
    }

    const {
      service_name,
      service_description,
      service_category_id,
      service_subcategory_id,
      service_price,
      service_images,
      service_status,
      service_visibility,
      location,
      attributes
    } = payload;

    if (service_name !== undefined) resolvedService.service_name = service_name;
    if (service_description !== undefined) resolvedService.service_description = service_description;
    if (service_category_id !== undefined) resolvedService.service_category_id = service_category_id;
    if (service_subcategory_id !== undefined) resolvedService.service_subcategory_id = service_subcategory_id;
    if (service_price !== undefined) resolvedService.service_price = Number(service_price);
    if (service_images !== undefined) resolvedService.service_images = Array.isArray(service_images) ? service_images : [];
    if (service_status !== undefined) resolvedService.service_status = service_status;
    if (service_visibility !== undefined) resolvedService.service_visibility = service_visibility;
    if (location !== undefined) resolvedService.location = location;
    if (attributes !== undefined) resolvedService.attributes = attributes;
    if (!resolvedService.service_id) resolvedService.service_id = createServiceId();

    await resolvedService.save();

    dispatchSyncEvent('ServiceUpdated', resolvedService.service_id);

    return {
      message: 'Service updated successfully',
      service: resolvedService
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
    });

    if (!service && seller_id) {
      const legacyService = await Service.collection.findOne({
        sellerId: seller_id,
        ...buildIdentifierFilter(service_id)
      });

      if (legacyService) {
        await migrateLegacyServiceDocument({ serviceDocument: legacyService, provider_id });
        await Service.findOneAndDelete({
          provider_id,
          ...buildIdentifierFilter(service_id)
        });
      }
    }

    if (!service) {
      throw new AppError(404, 'Service not found');
    }

    dispatchSyncEvent('ServiceDeleted', service_id);

    return {
      message: 'Service deleted successfully'
    };
  }

  async changeServiceStatus({ seller_id, provider_id, service_id, service_status }) {
    if (!provider_id) {
      throw new AppError(400, 'provider_id is required');
    }

    await ensureProviderActive(provider_id, seller_id);

    const service = await Service.findOne({
      provider_id,
      ...buildIdentifierFilter(service_id)
    });

    if (!service && seller_id) {
      const legacyService = await Service.collection.findOne({
        sellerId: seller_id,
        ...buildIdentifierFilter(service_id)
      });

      if (legacyService) {
        await migrateLegacyServiceDocument({ serviceDocument: legacyService, provider_id });
      }
    }

    const resolvedService = service || await Service.findOne({
      provider_id,
      ...buildIdentifierFilter(service_id)
    });

    if (!resolvedService) {
      throw new AppError(404, 'Service not found');
    }

    resolvedService.service_status = service_status;
    if (!resolvedService.service_id) {
      resolvedService.service_id = createServiceId();
    }
    await resolvedService.save();

    dispatchSyncEvent('ServiceUpdated', service_id);

    return {
      message: 'Service status updated successfully',
      service: resolvedService
    };
  }
}
