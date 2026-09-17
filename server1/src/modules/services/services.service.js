import mongoose from 'mongoose';
import { AppError } from '../../shared/base/AppError.js';
import { Service } from './services.model.js';
import { PricePoliciesManagement } from '../pricePoliciesManagement/pricePoliciesManagement.model.js';
import { createServiceId } from '../../shared/utils/idGenerator.js';
import { dispatchSyncEvent } from '../../shared/utils/eventDispatcher.js';
import { escapeRegex } from '../../shared/utils/regexHelper.js';

const buildIdentifierFilter = (serviceId) => {
  if (mongoose.Types.ObjectId.isValid(serviceId)) {
    return {
      $or: [
        { _id: serviceId },
        { service_id: serviceId }
      ]
    };
  }

  return { service_id: serviceId };
};

const buildLegacyIdentifierFilter = (serviceId) => {
  if (mongoose.Types.ObjectId.isValid(serviceId)) {
    return {
      $or: [
        { _id: new mongoose.Types.ObjectId(serviceId) },
        { service_id: serviceId }
      ]
    };
  }

  return { service_id: serviceId };
};

const normalizeText = (value) => (typeof value === 'string' ? value.trim() : '');

const ensureServiceId = (serviceLike = {}) => {
  const currentServiceId = normalizeText(serviceLike.service_id);
  return currentServiceId || createServiceId();
};

const migrateLegacyServiceDocument = async ({ serviceDocument, shopId }) => {
  if (!serviceDocument?._id || !shopId) {
    return;
  }

  let nextServiceId = ensureServiceId(serviceDocument);

  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      await Service.collection.updateOne(
        { _id: serviceDocument._id },
        {
          $set: {
            shopId,
            service_id: nextServiceId
          },
          $unset: {
            sellerId: ''
          }
        }
      );

      return;
    } catch (error) {
      if (error?.code === 11000 && attempt < 3) {
        nextServiceId = createServiceId();
        continue;
      }

      throw error;
    }
  }
};

export class ServicesService {
  async addService({ shopId, payload }) {
    if (!shopId) {
      throw new AppError(400, 'shopId is required');
    }

    let service = null;

    for (let attempt = 0; attempt < 4; attempt += 1) {
      try {
        const serviceNameVal = payload.service_name ?? payload.serviceName ?? '';
        const descriptionVal = payload.service_description ?? payload.description ?? '';
        const categoryVal = payload.service_category_id || payload.category || 'general';
        const subcategoryVal = payload.service_subcategory_id || payload.subcategory || 'general';
        const priceVal = payload.service_price !== undefined ? Number(payload.service_price) : (Number(payload.price) || 99);
        const imagesVal = Array.isArray(payload.service_images) ? payload.service_images : (Array.isArray(payload.images) ? payload.images : []);
        const statusVal = payload.service_status || payload.status || 'active';

        service = await Service.create({
          service_id: createServiceId(),
          provider_id: shopId,
          seller_id: payload.seller_id || null,
          service_name: serviceNameVal,
          service_description: descriptionVal,
          service_category_id: categoryVal,
          service_subcategory_id: subcategoryVal,
          service_price: priceVal,
          service_images: imagesVal,
          service_status: statusVal,
          service_visibility: payload.service_visibility || 'public',
          shopId,
          serviceName: serviceNameVal,
          description: descriptionVal,
          category: categoryVal,
          subcategory: subcategoryVal,
          price: priceVal,
          location: payload.location ?? '',
          images: imagesVal,
          status: statusVal,
          attributes: payload.attributes && typeof payload.attributes === 'object' ? payload.attributes : {}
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
      shopId,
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

  async getServices({ sellerId, shopId, filters }) {
    if (!shopId) {
      throw new AppError(400, 'shopId is required');
    }

    if (sellerId) {
      const legacyServices = await Service.collection
        .find({ shopId: { $exists: false }, sellerId })
        .toArray();

      await Promise.all(
        legacyServices.map((item) => migrateLegacyServiceDocument({ serviceDocument: item, shopId }))
      );
    }

    const andFilters = [{ shopId }];

    if (filters?.status) andFilters.push({ status: filters.status });
    if (filters?.category) andFilters.push({ category: filters.category });
    if (filters?.subcategory) andFilters.push({ subcategory: filters.subcategory });

    if (filters?.search) {
      const escaped = escapeRegex(filters.search);
      andFilters.push({
        $or: [
          { service_id: { $regex: escaped, $options: 'i' } },
          { serviceName: { $regex: escaped, $options: 'i' } },
          { description: { $regex: escaped, $options: 'i' } }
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
        missingServiceIds.map((item) => migrateLegacyServiceDocument({ serviceDocument: item, shopId }))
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

  async getSingleService({ sellerId, shopId, serviceId }) {
    if (!shopId) {
      throw new AppError(400, 'shopId is required');
    }

    const service = await Service.findOne({
      shopId,
      ...buildIdentifierFilter(serviceId)
    });

    if (!service && sellerId) {
      const legacyService = await Service.collection.findOne({
        sellerId,
        ...buildLegacyIdentifierFilter(serviceId)
      });

      if (legacyService) {
        await migrateLegacyServiceDocument({ serviceDocument: legacyService, shopId });
      }
    }

    const resolvedService = service || await Service.findOne({
      shopId,
      ...buildIdentifierFilter(serviceId)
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

  async updateService({ sellerId, shopId, serviceId, payload }) {
    if (!shopId) {
      throw new AppError(400, 'shopId is required');
    }

    const service = await Service.findOne({
      shopId,
      ...buildIdentifierFilter(serviceId)
    });

    if (!service && sellerId) {
      const legacyService = await Service.collection.findOne({
        sellerId,
        ...buildLegacyIdentifierFilter(serviceId)
      });

      if (legacyService) {
        await migrateLegacyServiceDocument({ serviceDocument: legacyService, shopId });
      }
    }

    const resolvedService = service || await Service.findOne({
      shopId,
      ...buildIdentifierFilter(serviceId)
    });

    if (!resolvedService) {
      throw new AppError(404, 'Service not found');
    }

    const serviceNameVal = payload.service_name !== undefined ? payload.service_name : payload.serviceName;
    if (serviceNameVal !== undefined) {
      resolvedService.service_name = serviceNameVal;
      resolvedService.serviceName = serviceNameVal;
    }

    const descVal = payload.service_description !== undefined ? payload.service_description : payload.description;
    if (descVal !== undefined) {
      resolvedService.service_description = descVal;
      resolvedService.description = descVal;
    }

    const catVal = payload.service_category_id !== undefined ? payload.service_category_id : payload.category;
    if (catVal !== undefined) {
      resolvedService.service_category_id = catVal;
      resolvedService.category = catVal;
    }

    const subcatVal = payload.service_subcategory_id !== undefined ? payload.service_subcategory_id : payload.subcategory;
    if (subcatVal !== undefined) {
      resolvedService.service_subcategory_id = subcatVal;
      resolvedService.subcategory = subcatVal;
    }

    const priceVal = payload.service_price !== undefined ? payload.service_price : payload.price;
    if (priceVal !== undefined) {
      resolvedService.service_price = priceVal;
      resolvedService.price = priceVal;
    }

    const imagesVal = payload.service_images !== undefined ? payload.service_images : payload.images;
    if (imagesVal !== undefined) {
      const arr = Array.isArray(imagesVal) ? imagesVal : [];
      resolvedService.service_images = arr;
      resolvedService.images = arr;
    }

    const statusVal = payload.service_status !== undefined ? payload.service_status : payload.status;
    if (statusVal !== undefined) {
      resolvedService.service_status = statusVal;
      resolvedService.status = statusVal;
    }

    if (payload.location !== undefined) resolvedService.location = payload.location;
    if (payload.attributes !== undefined) resolvedService.attributes = payload.attributes;
    if (!resolvedService.service_id) resolvedService.service_id = createServiceId();

    await resolvedService.save();

    dispatchSyncEvent('ServiceUpdated', resolvedService.service_id);

    return {
      message: 'Service updated successfully',
      service: resolvedService
    };
  }

  async deleteService({ sellerId, shopId, serviceId }) {
    if (!shopId) {
      throw new AppError(400, 'shopId is required');
    }

    const service = await Service.findOneAndDelete({
      shopId,
      ...buildIdentifierFilter(serviceId)
    });

    if (!service && sellerId) {
      const legacyService = await Service.collection.findOne({
        sellerId,
        ...buildLegacyIdentifierFilter(serviceId)
      });

      if (legacyService) {
        await migrateLegacyServiceDocument({ serviceDocument: legacyService, shopId });
      }
    }

    const resolvedService = service || await Service.findOneAndDelete({
      shopId,
      ...buildIdentifierFilter(serviceId)
    });

    if (!resolvedService) {
      throw new AppError(404, 'Service not found');
    }

    dispatchSyncEvent('ServiceDeleted', serviceId);

    return {
      message: 'Service deleted successfully'
    };
  }

  async changeServiceStatus({ sellerId, shopId, serviceId, status }) {
    if (!shopId) {
      throw new AppError(400, 'shopId is required');
    }

    const service = await Service.findOne({
      shopId,
      ...buildIdentifierFilter(serviceId)
    });

    if (!service && sellerId) {
      const legacyService = await Service.collection.findOne({
        sellerId,
        ...buildLegacyIdentifierFilter(serviceId)
      });

      if (legacyService) {
        await migrateLegacyServiceDocument({ serviceDocument: legacyService, shopId });
      }
    }

    const resolvedService = service || await Service.findOne({
      shopId,
      ...buildIdentifierFilter(serviceId)
    });

    if (!resolvedService) {
      throw new AppError(404, 'Service not found');
    }

    resolvedService.status = status;
    if (!resolvedService.service_id) {
      resolvedService.service_id = createServiceId();
    }
    await resolvedService.save();

    dispatchSyncEvent('ServiceUpdated', serviceId);

    return {
      message: 'Service status updated successfully',
      service: resolvedService
    };
  }
}
