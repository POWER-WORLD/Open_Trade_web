import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../identity/index.js';
import { asyncHandler } from '../../shared/middleware/asyncHandler.js';
import { validateBody } from '../../shared/middleware/validate.js';
import { ProductService } from './product.service.js';
import { ProductController } from './product.controller.js';
import { isValidHttpUrl } from '../../shared/utils/imageValidation.js';
import { normalizeTaxonomyValues } from '../../shared/utils/taxonomyHelper.js';

const router = Router();

const productService = new ProductService();
const productController = new ProductController({ productService });

const validateProductImages = (images, ctx) => {
  if (!Array.isArray(images) || !images.length) return;

  images.forEach((image, index) => {
    if (!image) return;

    if (!isValidHttpUrl(image)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['product_images', index],
        message: 'Images must be valid URLs'
      });
    }
  });
};

const normalizeTaxonomyInput = (value) => {
  if (value === undefined || value === null) return undefined;
  return normalizeTaxonomyValues(value);
};

const createProductSchema = z
  .object({
    shop_id: z.string().trim().optional(),
    product_name: z.string().trim().min(1, 'product_name is required'),
    product_description: z.string().optional().default(''),
    product_images: z.array(z.string().trim()).optional().default([]),
    product_price: z.coerce.number().min(0, 'product_price cannot be negative').optional().default(0),
    product_discount_price: z.coerce.number().min(0, 'product_discount_price cannot be negative').optional().default(0),
    product_stock_quantity: z.coerce.number().int().min(0, 'product_stock_quantity cannot be negative').optional().default(0),
    categories: z
      .preprocess(normalizeTaxonomyInput, z.array(z.string().trim()).min(1, 'At least one entry in categories is required'))
      .optional()
      .default(['general']),
    subcategories: z
      .preprocess(normalizeTaxonomyInput, z.array(z.string().trim()))
      .optional()
      .default([]),
    product_status: z.enum(['active', 'inactive']).optional().default('active'),
    product_visibility: z.enum(['public', 'private']).optional().default('public'),
    attributes: z.record(z.any()).optional().default({})
  })
  .superRefine((data, ctx) => {
    validateProductImages(data.product_images, ctx);
  });

const updateProductSchema = z
  .object({
    shop_id: z.string().trim().optional(),
    product_name: z.string().trim().min(1).optional(),
    product_description: z.string().optional(),
    product_images: z.array(z.string().trim()).optional(),
    product_price: z.coerce.number().min(0).optional(),
    product_discount_price: z.coerce.number().min(0).optional(),
    product_stock_quantity: z.coerce.number().int().min(0).optional(),
    categories: z
      .preprocess(normalizeTaxonomyInput, z.array(z.string().trim()).min(1, 'At least one entry in categories is required'))
      .optional(),
    subcategories: z
      .preprocess(normalizeTaxonomyInput, z.array(z.string().trim()))
      .optional(),
    product_status: z.enum(['active', 'inactive']).optional(),
    product_visibility: z.enum(['public', 'private']).optional(),
    attributes: z.record(z.any()).optional()
  })
  .superRefine((data, ctx) => {
    if (data.product_images) {
      validateProductImages(data.product_images, ctx);
    }
  });

const updateStatusSchema = z.object({
  product_status: z.enum(['active', 'inactive'])
});

router.post('/', requireAuth, validateBody(createProductSchema), asyncHandler(productController.addProduct));
router.get('/', requireAuth, asyncHandler(productController.getProducts));
router.put('/:product_id', requireAuth, validateBody(updateProductSchema), asyncHandler(productController.updateProduct));
router.delete('/:product_id', requireAuth, asyncHandler(productController.deleteProduct));
router.patch(
  '/:product_id/status',
  requireAuth,
  validateBody(updateStatusSchema),
  asyncHandler(productController.changeProductStatus)
);

export default router;
