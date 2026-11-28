import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { AppError } from '../../shared/base/AppError.js';
import { Product } from './product.model.js';
import { SellerShop } from '../account/entities/SellerShopEntity.js';
import { PriceInventoryManagement } from '../priceInventoryManagement/priceInventoryManagement.model.js';
import { createProductId } from '../../shared/utils/idGenerator.js';
import { dispatchSyncEvent } from '../../shared/utils/eventDispatcher.js';
import { escapeRegex } from '../../shared/utils/regexHelper.js';
import { buildPaginationMeta, parsePaginationParams } from '../../utils/apiHelpers.js';
import { delByPrefix, delCached, withCache } from '../../utils/cacheService.js';

const normalizeText = (value) => (typeof value === 'string' ? value.trim() : '');

const deriveCategory = (attributes = {}) => normalizeText(attributes.sellerType || attributes.category);

const deriveSubcategory = (attributes = {}) => normalizeText(attributes.sellerSubType || attributes.subcategory);

const mapProductForResponse = (productLike) => {
  const source = typeof productLike?.toObject === 'function' ? productLike.toObject() : productLike;
  const attributes = source?.attributes && typeof source.attributes === 'object' ? source.attributes : {};

  const productName = source?.product_name || '';
  const description = source?.product_description || '';
  const images = Array.isArray(source?.product_images) ? source.product_images : [];
  const status = source?.product_status || 'active';
  const price = source?.product_price !== undefined ? source.product_price : 0;
  const stock = source?.product_stock_quantity !== undefined ? source.product_stock_quantity : 0;

  return {
    ...source,
    product_id: source?.product_id,
    shop_id: source?.shop_id,
    product_name: productName,
    product_description: description,
    product_images: images,
    product_price: price,
    product_stock_quantity: stock,
    product_status: status,
    product_category_id: source?.product_category_id || deriveCategory(attributes),
    product_subcategory_id: source?.product_subcategory_id || deriveSubcategory(attributes)
  };
};

const buildIdentifierFilter = (product_id) => {
  if (mongoose.Types.ObjectId.isValid(product_id)) {
    return {
      $or: [
        { _id: product_id },
        { product_id }
      ]
    };
  }

  return { product_id };
};

const BLOCKED_PRODUCT_ATTRIBUTE_KEYS = new Set([
  'price',
  'sellingPrice',
  'mrp',
  'distributorPrice',
  'quotedUnitPrice',
  'sellingPricePerLicense',
  'bundlePrice',
  'annualPlanPrice',
  'extendedLicensePrice',
  'basePrice',
  'discountedPrice',
  'listPrice',
  'salePrice',
  'costPrice',
  'taxRate',
  'taxClass',
  'discountType',
  'discountValue',
  'stock',
  'stockQuantity',
  'availableStock',
  'reservedStock',
  'incomingStock',
  'reorderLevel',
  'safetyStock',
  'minOrderQty',
  'maxOrderQty',
  'allowBackorder',
  'availableDownloads',
  'sku',
  'barcode',
  'hsnCode',
  'gtin',
  'internalReference'
]);

const buildAttributes = (payload = {}) => {
  const baseAttributes = payload.attributes && typeof payload.attributes === 'object'
    ? { ...payload.attributes }
    : {};

  Object.keys(baseAttributes).forEach((key) => {
    if (BLOCKED_PRODUCT_ATTRIBUTE_KEYS.has(key)) {
      delete baseAttributes[key];
    }
  });

  const category = normalizeText(payload.category || payload.sellerType);
  const subcategory = normalizeText(payload.subcategory || payload.sellerSubType);

  if (category) {
    baseAttributes.sellerType = category;
    baseAttributes.category = category;
  }

  if (subcategory) {
    baseAttributes.sellerSubType = subcategory;
    baseAttributes.subcategory = subcategory;
  }

  return baseAttributes;
};

const ensureShopActive = async (shop_id, seller_id) => {
  const shop = await SellerShop.findOne({
    $or: [{ shop_id }, { seller_id }]
  })
    .select('shop_status')
    .lean();
  if (shop && ['inactive', 'deactivated', 'suspended', 'banned', 'blocked'].includes(String(shop.shop_status || '').toLowerCase())) {
    throw new AppError(403, 'Your seller account or shop is currently deactivated/suspended. Product operations are restricted.');
  }
};

async function invalidateProductCaches(shop_id, seller_id) {
  await Promise.allSettled([
    delByPrefix(`seller1:v1:products:shop:${shop_id}:`),
    delByPrefix(`seller1:v1:price-inv:shop:${shop_id}:`),
    delByPrefix(`seller1:v1:sku:shop:${shop_id}:`),
    seller_id
      ? delCached(`seller1:v1:dashboard:seller:${seller_id}`)
      : delByPrefix('seller1:v1:dashboard:seller:')
  ]);
}

export class ProductService {
  async addProduct({ seller_id, shop_id, payload }) {
    if (!shop_id) {
      throw new AppError(400, 'shop_id is required');
    }

    await ensureShopActive(shop_id, seller_id);

    const attributes = buildAttributes(payload);
    let product = null;

    for (let attempt = 0; attempt < 4; attempt += 1) {
      try {
        const productNameVal = payload.product_name || '';
        const descriptionVal = payload.product_description || '';
        const imagesVal = Array.isArray(payload.product_images) ? payload.product_images : [];
        const statusVal = payload.product_status || 'active';
        const priceVal = payload.product_price !== undefined ? Number(payload.product_price) : 0;
        const stockVal = payload.product_stock_quantity !== undefined ? Number(payload.product_stock_quantity) : 0;
        const categoryVal = payload.product_category_id || 'general';
        const subcategoryVal = payload.product_subcategory_id || 'general';
        const slugify = (text) =>
          String(text || '')
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '') || 'product';
        const productIdVal = createProductId();
        const productSlugVal = `${slugify(productNameVal)}-${productIdVal.slice(-6)}`;

        product = await Product.create({
          product_id: productIdVal,
          product_slug: productSlugVal,
          shop_id,
          seller_id: seller_id || null,
          product_name: productNameVal,
          product_description: descriptionVal,
          product_price: priceVal,
          product_discount_price: payload.product_discount_price !== undefined ? Number(payload.product_discount_price) : 0,
          product_stock_quantity: stockVal,
          product_category_id: categoryVal,
          product_subcategory_id: subcategoryVal,
          product_images: imagesVal,
          product_status: statusVal,
          product_visibility: payload.product_visibility || 'public',
          attributes
        });
        break;
      } catch (error) {
        if (error?.code === 11000 && error?.keyPattern?.product_id && attempt < 3) {
          continue;
        }

        throw error;
      }
    }

    const initialPrice = Number(payload.product_price || 0);
    const initialStock = Number(payload.product_stock_quantity || 0);

    await PriceInventoryManagement.create({
      shop_id,
      shopId: shop_id,
      product_id: product.product_id,
      productId: product.product_id,
      pricing: {
        currency: payload.currency || 'INR',
        listPrice: initialPrice,
        salePrice: initialPrice,
        costPrice: Math.round(initialPrice * 0.5),
        taxRate: 0,
        discountType: 'none',
        discountValue: 0
      },
      inventory: {
        inventory_available_quantity: initialStock,
        inventory_reserved_quantity: 0,
        incomingStock: 0,
        inventory_reorder_level: 5,
        safetyStock: 2,
        allowBackorder: false,
        minOrderQty: 1,
        maxOrderQty: 0
      },
      status: 'active',
      updatedBy: seller_id || ''
    });

    await invalidateProductCaches(shop_id, seller_id);
    dispatchSyncEvent('ProductCreated', product.product_id);

    return {
      message: 'Product added successfully',
      product: mapProductForResponse(product)
    };
  }

  async getProducts({ seller_id, shop_id, filters = {} }) {
    if (!shop_id) {
      throw new AppError(400, 'shop_id is required');
    }

    const pagination = parsePaginationParams(filters, { defaultLimit: 20, maxLimit: 100 });
    const filterHash = crypto
      .createHash('sha1')
      .update(JSON.stringify({
        status: filters?.status || '',
        category: filters?.category || '',
        subcategory: filters?.subcategory || '',
        search: filters?.search || '',
        page: pagination.enabled ? pagination.page : 0,
        limit: pagination.enabled ? pagination.limit : 0
      }))
      .digest('hex')
      .slice(0, 12);

    const fetcher = async () => {
      const andFilters = [{ shop_id }];

      if (filters?.status) {
        andFilters.push({ product_status: filters.status });
      }

      if (filters?.category) {
        andFilters.push({
          $or: [
            { product_category_id: filters.category },
            { 'attributes.category': filters.category }
          ]
        });
      }

      if (filters?.subcategory) {
        andFilters.push({
          $or: [
            { product_subcategory_id: filters.subcategory },
            { 'attributes.subcategory': filters.subcategory }
          ]
        });
      }

      if (filters?.search) {
        const escaped = escapeRegex(filters.search);
        andFilters.push({
          $or: [
            { product_id: { $regex: escaped, $options: 'i' } },
            { product_name: { $regex: escaped, $options: 'i' } },
            { product_description: { $regex: escaped, $options: 'i' } }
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
            from: 'price_inventory_management',
            localField: 'product_id',
            foreignField: 'product_id',
            as: 'priceInventory'
          }
        },
        {
          $addFields: {
            pricing: { $arrayElemAt: ['$priceInventory.pricing', 0] },
            inventory: { $arrayElemAt: ['$priceInventory.inventory', 0] }
          }
        },
        { $project: { priceInventory: 0 } }
      );

      const [products, total] = await Promise.all([
        Product.aggregate(pipeline),
        pagination.enabled ? Product.countDocuments(query) : Promise.resolve(null)
      ]);

      const mapped = products.map((item) => mapProductForResponse(item));

      if (pagination.enabled) {
        return {
          products: mapped,
          total,
          pagination: buildPaginationMeta({ page: pagination.page, limit: pagination.limit, total })
        };
      }

      return {
        products: mapped,
        total: mapped.length
      };
    };

    if (filters?.search) {
      return fetcher();
    }

    return withCache(`seller1:v1:products:shop:${shop_id}:h:${filterHash}`, 30, fetcher);
  }

  async updateProduct({ seller_id, shop_id, product_id, payload }) {
    if (!shop_id) {
      throw new AppError(400, 'shop_id is required');
    }

    const [, resolvedProduct] = await Promise.all([
      ensureShopActive(shop_id, seller_id),
      Product.findOne({
        shop_id,
        ...buildIdentifierFilter(product_id)
      })
    ]);

    if (!resolvedProduct) {
      throw new AppError(404, 'Product not found');
    }

    const {
      product_name,
      product_description,
      product_images,
      product_status,
      product_price,
      product_stock_quantity,
      product_category_id,
      product_subcategory_id,
      product_visibility,
      attributes
    } = payload;

    if (product_name !== undefined) {
      resolvedProduct.product_name = product_name;
    }
    if (product_description !== undefined) {
      resolvedProduct.product_description = product_description;
    }
    if (product_images !== undefined) {
      resolvedProduct.product_images = Array.isArray(product_images) ? product_images : [];
    }
    if (product_status !== undefined) {
      resolvedProduct.product_status = product_status;
    }
    if (product_price !== undefined) {
      resolvedProduct.product_price = Number(product_price);
    }
    if (product_stock_quantity !== undefined) {
      resolvedProduct.product_stock_quantity = Number(product_stock_quantity);
    }
    if (product_category_id !== undefined) {
      resolvedProduct.product_category_id = product_category_id;
    }
    if (product_subcategory_id !== undefined) {
      resolvedProduct.product_subcategory_id = product_subcategory_id;
    }
    if (product_visibility !== undefined) {
      resolvedProduct.product_visibility = product_visibility;
    }
    if (attributes !== undefined) {
      resolvedProduct.attributes = buildAttributes({ attributes });
    }

    await resolvedProduct.save();
    await invalidateProductCaches(shop_id, seller_id);
    dispatchSyncEvent('ProductUpdated', resolvedProduct.product_id);

    return {
      message: 'Product updated successfully',
      product: mapProductForResponse(resolvedProduct)
    };
  }

  async deleteProduct({ seller_id, shop_id, product_id }) {
    if (!shop_id) {
      throw new AppError(400, 'shop_id is required');
    }

    await ensureShopActive(shop_id, seller_id);

    const product = await Product.findOneAndDelete({
      shop_id,
      ...buildIdentifierFilter(product_id)
    }).lean();

    if (!product) {
      throw new AppError(404, 'Product not found');
    }

    await invalidateProductCaches(shop_id, seller_id);
    dispatchSyncEvent('ProductDeleted', product.product_id || product_id);

    return {
      message: 'Product deleted successfully'
    };
  }

  async changeProductStatus({ seller_id, shop_id, product_id, product_status }) {
    if (!shop_id) {
      throw new AppError(400, 'shop_id is required');
    }

    const [, product] = await Promise.all([
      ensureShopActive(shop_id, seller_id),
      Product.findOne({
        shop_id,
        ...buildIdentifierFilter(product_id)
      })
    ]);

    if (!product) {
      throw new AppError(404, 'Product not found');
    }

    product.product_status = product_status;
    await product.save();
    await invalidateProductCaches(shop_id, seller_id);
    dispatchSyncEvent('ProductUpdated', product.product_id || product_id);

    return {
      message: 'Product status updated successfully',
      product: mapProductForResponse(product)
    };
  }
}
