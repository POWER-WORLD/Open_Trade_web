import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../identity/index.js';
import { asyncHandler } from '../../shared/middleware/asyncHandler.js';
import { validateBody } from '../../shared/middleware/validate.js';
import { ProductService } from './product.service.js';
import { ProductController } from './product.controller.js';
import { isValidHttpUrl } from '../../shared/utils/imageValidation.js';

const router = Router();

const productService = new ProductService();
const productController = new ProductController({ productService });

const getStringValue = (value) => {
  if (value === undefined || value === null) {
    return '';
  }

  return String(value).trim();
};

const getNumberValue = (value) => {
  const next = Number(value);
  return Number.isFinite(next) ? next : undefined;
};

const normalizeProductPayload = (payload = {}, { requireAllFields = false } = {}) => {
  const normalizedProductName =
    getStringValue(payload.productName) ||
    getStringValue(payload.title) ||
    getStringValue(payload.name) ||
    getStringValue(payload.templateTitle) ||
    getStringValue(payload.courseTitle) ||
    getStringValue(payload.contentTitle);

  const normalizedCategory = getStringValue(payload.category) || getStringValue(payload.sellerType);
  const normalizedSubcategory = getStringValue(payload.subcategory) || getStringValue(payload.sellerSubType);

  const normalizedImages = Array.isArray(payload.images)
    ? payload.images.map((item) => String(item || '').trim()).filter(Boolean)
    : Array.isArray(payload.imageUrls)
      ? payload.imageUrls.map((item) => String(item || '').trim()).filter(Boolean)
      : [];

  const normalizedStatus = payload.status === 'inactive' ? 'inactive' : 'active';

  const attributes = payload.attributes && typeof payload.attributes === 'object'
    ? payload.attributes
    : {};

  if (normalizedCategory) {
    attributes.sellerType = normalizedCategory;
    attributes.category = normalizedCategory;
  }

  if (normalizedSubcategory) {
    attributes.sellerSubType = normalizedSubcategory;
    attributes.subcategory = normalizedSubcategory;
  }

  const result = {
    productName: normalizedProductName,
    description: getStringValue(payload.description),
    images: normalizedImages,
    status: normalizedStatus,
    attributes
  };

  if (requireAllFields) {
    if (!result.productName) {
      throw new Error('productName is required (or provide title/name)');
    }
  }

  return result;
};

const validateProductImages = (images, ctx) => {
  if (!Array.isArray(images) || !images.length) return;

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

const createProductSchema = z
  .object({
    productName: z.any().optional(),
    title: z.any().optional(),
    name: z.any().optional(),
    templateTitle: z.any().optional(),
    courseTitle: z.any().optional(),
    contentTitle: z.any().optional(),
    description: z.any().optional(),
    price: z.any().optional(),
    sellingPrice: z.any().optional(),
    mrp: z.any().optional(),
    distributorPrice: z.any().optional(),
    quotedUnitPrice: z.any().optional(),
    sellingPricePerLicense: z.any().optional(),
    bundlePrice: z.any().optional(),
    annualPlanPrice: z.any().optional(),
    extendedLicensePrice: z.any().optional(),
    category: z.any().optional(),
    sellerType: z.any().optional(),
    subcategory: z.any().optional(),
    sellerSubType: z.any().optional(),
    images: z.array(z.any()).optional(),
    imageUrls: z.array(z.any()).optional(),
    status: z.any().optional(),
    attributes: z.record(z.any()).optional()
  })
  .passthrough()
  .superRefine((payload, ctx) => {
    const normalized = normalizeProductPayload(payload, { requireAllFields: false });
    validateProductImages(normalized.images, ctx);
  })
  .transform((payload, ctx) => {
    try {
      return normalizeProductPayload(payload, { requireAllFields: true });
    } catch (error) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: error.message || 'Invalid product payload'
      });
      return z.NEVER;
    }
  });

const updateProductSchema = z
  .object({
    productName: z.any().optional(),
    title: z.any().optional(),
    name: z.any().optional(),
    templateTitle: z.any().optional(),
    courseTitle: z.any().optional(),
    contentTitle: z.any().optional(),
    description: z.any().optional(),
    price: z.any().optional(),
    sellingPrice: z.any().optional(),
    mrp: z.any().optional(),
    distributorPrice: z.any().optional(),
    quotedUnitPrice: z.any().optional(),
    sellingPricePerLicense: z.any().optional(),
    bundlePrice: z.any().optional(),
    annualPlanPrice: z.any().optional(),
    extendedLicensePrice: z.any().optional(),
    category: z.any().optional(),
    sellerType: z.any().optional(),
    subcategory: z.any().optional(),
    sellerSubType: z.any().optional(),
    images: z.array(z.any()).optional(),
    imageUrls: z.array(z.any()).optional(),
    status: z.any().optional(),
    attributes: z.record(z.any()).optional()
  })
  .passthrough()
  .superRefine((payload, ctx) => {
    if (payload.images === undefined && payload.imageUrls === undefined) return;
    const normalized = normalizeProductPayload(payload, { requireAllFields: false });
    validateProductImages(normalized.images, ctx);
  })
  .transform((payload) => {
    const normalized = normalizeProductPayload(payload, { requireAllFields: false });
    const result = {};

    if (normalized.productName) result.productName = normalized.productName;
    if (payload.description !== undefined) result.description = normalized.description;
    if (payload.images !== undefined || payload.imageUrls !== undefined) result.images = normalized.images;
    if (payload.status !== undefined) result.status = normalized.status;

    const shouldSetAttributes =
      payload.attributes !== undefined ||
      payload.category !== undefined ||
      payload.sellerType !== undefined ||
      payload.subcategory !== undefined ||
      payload.sellerSubType !== undefined;

    if (shouldSetAttributes) {
      result.attributes = normalized.attributes;
    }

    return result;
  });

const updateStatusSchema = z.object({
  status: z.enum(['active', 'inactive'])
});

router.post('/', requireAuth, validateBody(createProductSchema), asyncHandler(productController.addProduct));
router.get('/', requireAuth, asyncHandler(productController.getProducts));
router.put('/:productId', requireAuth, validateBody(updateProductSchema), asyncHandler(productController.updateProduct));
router.delete('/:productId', requireAuth, asyncHandler(productController.deleteProduct));
router.patch(
  '/:productId/status',
  requireAuth,
  validateBody(updateStatusSchema),
  asyncHandler(productController.changeProductStatus)
);

export default router;
