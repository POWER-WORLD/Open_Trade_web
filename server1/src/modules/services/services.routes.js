import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../identity/index.js';
import { asyncHandler } from '../../shared/middleware/asyncHandler.js';
import { validateBody } from '../../shared/middleware/validate.js';
import { ServicesService } from './services.service.js';
import { ServicesController } from './services.controller.js';
import { isValidHttpUrl } from '../../shared/utils/imageValidation.js';
import { normalizeTaxonomyValues } from '../../shared/utils/taxonomyHelper.js';

const router = Router();

const servicesService = new ServicesService();
const servicesController = new ServicesController({ servicesService });

const validateServiceImages = (images, ctx) => {
  if (!Array.isArray(images) || images.length === 0) return;

  images.forEach((image, index) => {
    if (!image) return;

    if (!isValidHttpUrl(image)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['service_images', index],
        message: 'Images must be valid URLs'
      });
    }
  });
};

const normalizeTaxonomyInput = (value) => {
  if (value === undefined || value === null) return undefined;
  return normalizeTaxonomyValues(value);
};

const createServiceSchema = z
  .object({
    shop_id: z.string().trim().optional(),
    provider_id: z.string().trim().optional(),
    service_name: z.string().trim().min(1, 'service_name is required'),
    service_description: z.string().optional().default(''),
    categories: z.preprocess(
      normalizeTaxonomyInput,
      z.array(z.string().trim()).min(1, 'At least one entry in categories is required')
    ),
    subcategories: z
      .preprocess(normalizeTaxonomyInput, z.array(z.string().trim()))
      .optional()
      .default([]),
    service_price: z.coerce.number().min(0, 'service_price must be greater than or equal to 0'),
    service_images: z.array(z.string().trim()).optional().default([]),
    service_status: z.enum(['active', 'inactive']).optional().default('active'),
    service_visibility: z.enum(['public', 'private']).optional().default('public'),
    attributes: z.record(z.any()).optional().default({})
  })
  .superRefine((data, ctx) => {
    validateServiceImages(data.service_images, ctx);
  });

const updateServiceSchema = z
  .object({
    service_name: z.string().trim().min(1).optional(),
    service_description: z.string().optional(),
    categories: z
      .preprocess(normalizeTaxonomyInput, z.array(z.string().trim()).min(1, 'At least one entry in categories is required'))
      .optional(),
    subcategories: z
      .preprocess(normalizeTaxonomyInput, z.array(z.string().trim()))
      .optional(),
    service_price: z.coerce.number().min(0).optional(),
    service_images: z.array(z.string().trim()).optional(),
    service_status: z.enum(['active', 'inactive']).optional(),
    service_visibility: z.enum(['public', 'private']).optional(),
    attributes: z.record(z.any()).optional()
  })
  .superRefine((data, ctx) => {
    if (data.service_images) {
      validateServiceImages(data.service_images, ctx);
    }
  });

const updateStatusSchema = z.object({
  service_status: z.enum(['active', 'inactive'])
});

router.post('/', requireAuth, validateBody(createServiceSchema), asyncHandler(servicesController.addService));
router.get('/', requireAuth, asyncHandler(servicesController.getServices));
router.get('/:service_id', requireAuth, asyncHandler(servicesController.getSingleService));
router.put('/:service_id', requireAuth, validateBody(updateServiceSchema), asyncHandler(servicesController.updateService));
router.delete('/:service_id', requireAuth, asyncHandler(servicesController.deleteService));
router.patch('/:service_id/status', requireAuth, validateBody(updateStatusSchema), asyncHandler(servicesController.changeServiceStatus));

export default router;
