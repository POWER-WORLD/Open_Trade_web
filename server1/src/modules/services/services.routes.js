import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../identity/index.js';
import { asyncHandler } from '../../shared/middleware/asyncHandler.js';
import { validateBody } from '../../shared/middleware/validate.js';
import { ServicesService } from './services.service.js';
import { ServicesController } from './services.controller.js';
import { isValidHttpUrl } from '../../shared/utils/imageValidation.js';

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
        path: ['images', index],
        message: 'Images must be valid URLs'
      });
    }
  });
};

const baseServiceSchema = z.object({
  serviceName: z.string().trim().min(1, 'serviceName is required'),
  description: z.string().optional().default(''),
  category: z.string().trim().min(1, 'category is required'),
  subcategory: z.string().trim().min(1, 'subcategory is required'),
  price: z.number().min(0, 'price must be greater than or equal to 0'),
  location: z.any().optional(),
  images: z.array(z.string().trim()).optional().default([]),
  status: z.enum(['active', 'inactive']).optional().default('active'),
  attributes: z.record(z.any()).optional().default({})
});

const createServiceSchema = baseServiceSchema.superRefine((payload, ctx) => {
  validateServiceImages(payload.images, ctx);
});

const updateServiceSchema = baseServiceSchema.partial().superRefine((payload, ctx) => {
  if (payload.images === undefined) return;
  validateServiceImages(payload.images, ctx);
});
const updateStatusSchema = z.object({
  status: z.enum(['active', 'inactive'])
});

router.post('/', requireAuth, validateBody(createServiceSchema), asyncHandler(servicesController.addService));
router.get('/', requireAuth, asyncHandler(servicesController.getServices));
router.get('/:serviceId', requireAuth, asyncHandler(servicesController.getSingleService));
router.put('/:serviceId', requireAuth, validateBody(updateServiceSchema), asyncHandler(servicesController.updateService));
router.delete('/:serviceId', requireAuth, asyncHandler(servicesController.deleteService));
router.patch('/:serviceId/status', requireAuth, validateBody(updateStatusSchema), asyncHandler(servicesController.changeServiceStatus));

export default router;
