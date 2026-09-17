import mongoose from 'mongoose';
import { AppError } from '../../shared/base/AppError.js';
import { Product } from './product.model.js';
import { PriceInventoryManagement } from '../priceInventoryManagement/priceInventoryManagement.model.js';
import { createProductId } from '../../shared/utils/idGenerator.js';
import { dispatchSyncEvent } from '../../shared/utils/eventDispatcher.js';
import { escapeRegex } from '../../shared/utils/regexHelper.js';

const normalizeText = (value) => (typeof value === 'string' ? value.trim() : '');

const deriveCategory = (attributes = {}) => normalizeText(attributes.sellerType || attributes.category);

const deriveSubcategory = (attributes = {}) => normalizeText(attributes.sellerSubType || attributes.subcategory);

const mapProductForResponse = (productLike) => {
  const source = typeof productLike?.toObject === 'function' ? productLike.toObject() : productLike;
  const attributes = source?.attributes && typeof source.attributes === 'object' ? source.attributes : {};

  const productName = source?.product_name || source?.productName || '';
  const description = source?.product_description || source?.description || '';
  const images = Array.isArray(source?.product_images) && source.product_images.length > 0
    ? source.product_images
    : (Array.isArray(source?.images) ? source.images : []);
  const status = source?.product_status || source?.status || 'active';
  const price = source?.product_price !== undefined ? source.product_price : (source?.price ?? 99);
  const stock = source?.product_stock_quantity !== undefined ? source.product_stock_quantity : (source?.stock ?? 100);

  return {
    ...source,
    // Canonical fields (SSOT)
    product_id: source?.product_id,
    shop_id: source?.shop_id || source?.shopId,
    product_name: productName,
    product_description: description,
    product_images: images,
    product_price: price,
    product_stock_quantity: stock,
    product_status: status,

    // Legacy fields for backward compatibility
    productName,
    description,
    images,
    status,
    category: deriveCategory(attributes),
    subcategory: deriveSubcategory(attributes)
  };
};

const buildIdentifierFilter = (productId) => {
  if (mongoose.Types.ObjectId.isValid(productId)) {
    return {
      $or: [
        { _id: productId },
        { product_id: productId }
      ]
    };
  }

  return { product_id: productId };
};

const buildLegacyIdentifierFilter = (productId) => {
  if (mongoose.Types.ObjectId.isValid(productId)) {
    return {
      $or: [
        { _id: new mongoose.Types.ObjectId(productId) },
        { product_id: productId }
      ]
    };
  }

  return { product_id: productId };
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

export class ProductService {
  async addProduct({ sellerId, shopId, payload }) {
    if (!shopId) {
      throw new AppError(400, 'shopId is required');
    }

    const attributes = buildAttributes(payload);
    let product = null;

    for (let attempt = 0; attempt < 4; attempt += 1) {
      try {
        const productNameVal = payload.product_name ?? payload.productName ?? '';
        const descriptionVal = payload.product_description ?? payload.description ?? '';
        const imagesVal = Array.isArray(payload.product_images) ? payload.product_images : (Array.isArray(payload.images) ? payload.images : []);
        const statusVal = payload.product_status || payload.status || 'active';
        const priceVal = payload.product_price !== undefined ? Number(payload.product_price) : (Number(payload.price) || 99);
        const stockVal = payload.product_stock_quantity !== undefined ? Number(payload.product_stock_quantity) : (Number(payload.stock) || 100);
        const categoryVal = payload.product_category_id || payload.category || 'general';
        const subcategoryVal = payload.product_subcategory_id || payload.subcategory || 'general';

        product = await Product.create({
          product_id: createProductId(),
          shop_id: shopId,
          seller_id: sellerId || null,
          product_name: productNameVal,
          product_description: descriptionVal,
          product_price: priceVal,
          product_stock_quantity: stockVal,
          product_category_id: categoryVal,
          product_subcategory_id: subcategoryVal,
          product_images: imagesVal,
          product_status: statusVal,
          product_visibility: payload.product_visibility || 'public',
          shopId,
          sellerId: sellerId || null,
          productName: productNameVal,
          description: descriptionVal,
          images: imagesVal,
          status: statusVal,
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

    // Automatically create a default price and inventory row so that the product is valid in the marketplace
    const initialPrice = Number(payload.price || payload.pricing?.listPrice || payload.attributes?.price || 99) || 99;
    const initialStock = Number(payload.stock || payload.inventory?.availableStock || payload.attributes?.stock || 100) || 100;

    await PriceInventoryManagement.create({
      shopId,
      productId: product.product_id,
      pricing: {
        currency: payload.currency || payload.pricing?.currency || 'INR',
        listPrice: initialPrice,
        salePrice: initialPrice,
        costPrice: Math.round(initialPrice * 0.5),
        taxRate: 0,
        discountType: 'none',
        discountValue: 0
      },
      inventory: {
        availableStock: initialStock,
        reservedStock: 0,
        incomingStock: 0,
        reorderLevel: 5,
        safetyStock: 2,
        allowBackorder: false,
        minOrderQty: 1,
        maxOrderQty: 0
      },
      status: 'active',
      updatedBy: sellerId || ''
    });

    dispatchSyncEvent('ProductCreated', product.product_id);

    return {
      message: 'Product added successfully',
      product: mapProductForResponse(product)
    };
  }

  async getProducts({ sellerId, shopId, filters }) {
    if (!shopId) {
      throw new AppError(400, 'shopId is required');
    }

    // Migrate legacy documents that were keyed by sellerId/category/subcategory.
    if (sellerId) {
      const legacyProducts = await Product.collection
        .find({ shopId: { $exists: false }, sellerId })
        .toArray();

      await Promise.all(
        legacyProducts.map((item) => {
          const nextAttributes = item.attributes && typeof item.attributes === 'object'
            ? { ...item.attributes }
            : {};

          if (normalizeText(item.category)) {
            nextAttributes.sellerType = normalizeText(item.category);
            nextAttributes.category = normalizeText(item.category);
          }

          if (normalizeText(item.subcategory)) {
            nextAttributes.sellerSubType = normalizeText(item.subcategory);
            nextAttributes.subcategory = normalizeText(item.subcategory);
          }

          return Product.collection.updateOne(
            { _id: item._id },
            {
              $set: {
                shopId,
                attributes: nextAttributes
              },
              $unset: {
                sellerId: '',
                category: '',
                subcategory: ''
              }
            }
          );
        })
      );
    }

    const andFilters = [{ shopId }];

    if (filters?.status) {
      andFilters.push({ status: filters.status });
    }

    if (filters?.category) {
      andFilters.push({
        $or: [
          { 'attributes.sellerType': filters.category },
          { 'attributes.category': filters.category }
        ]
      });
    }

    if (filters?.subcategory) {
      andFilters.push({
        $or: [
          { 'attributes.sellerSubType': filters.subcategory },
          { 'attributes.subcategory': filters.subcategory }
        ]
      });
    }

    if (filters?.search) {
      const escaped = escapeRegex(filters.search);
      andFilters.push({
        $or: [
          { product_id: { $regex: escaped, $options: 'i' } },
          { productName: { $regex: escaped, $options: 'i' } },
          { description: { $regex: escaped, $options: 'i' } }
        ]
      });
    }

    const query = andFilters.length === 1 ? andFilters[0] : { $and: andFilters };

        const products = await Product.aggregate([
      { $match: query },
      { $sort: { createdAt: -1 } },
      {
        $lookup: {
          from: 'price_inventory_management',
          localField: 'product_id',
          foreignField: 'productId',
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
    ]);

    return {
      products: products.map((item) => mapProductForResponse(item)),
      total: products.length
    };
  }

  async updateProduct({ sellerId, shopId, productId, payload }) {
    if (!shopId) {
      throw new AppError(400, 'shopId is required');
    }

    const product = await Product.findOne({
      shopId,
      ...buildIdentifierFilter(productId)
    });

    if (!product && sellerId) {
      const legacy = await Product.collection.findOne({
        sellerId,
        ...buildLegacyIdentifierFilter(productId)
      });

      if (legacy) {
        const nextAttributes = legacy.attributes && typeof legacy.attributes === 'object'
          ? { ...legacy.attributes }
          : {};

        if (normalizeText(legacy.category)) {
          nextAttributes.sellerType = normalizeText(legacy.category);
          nextAttributes.category = normalizeText(legacy.category);
        }

        if (normalizeText(legacy.subcategory)) {
          nextAttributes.sellerSubType = normalizeText(legacy.subcategory);
          nextAttributes.subcategory = normalizeText(legacy.subcategory);
        }

        await Product.collection.updateOne(
          { _id: legacy._id },
          {
            $set: {
              shopId,
              attributes: nextAttributes
            },
            $unset: {
              sellerId: '',
              category: '',
              subcategory: ''
            }
          }
        );
      }
    }

    const resolvedProduct = product || await Product.findOne({
      shopId,
      ...buildIdentifierFilter(productId)
    });

    if (!resolvedProduct) {
      throw new AppError(404, 'Product not found');
    }

    const nextAttributes = buildAttributes({
      ...payload,
      attributes: payload.attributes ?? resolvedProduct.attributes
    });

    const productNameVal = payload.product_name !== undefined ? payload.product_name : payload.productName;
    if (productNameVal !== undefined) {
      resolvedProduct.product_name = productNameVal;
      resolvedProduct.productName = productNameVal;
    }

    const descVal = payload.product_description !== undefined ? payload.product_description : payload.description;
    if (descVal !== undefined) {
      resolvedProduct.product_description = descVal;
      resolvedProduct.description = descVal;
    }

    const imagesVal = payload.product_images !== undefined ? payload.product_images : payload.images;
    if (imagesVal !== undefined) {
      const arr = Array.isArray(imagesVal) ? imagesVal : [];
      resolvedProduct.product_images = arr;
      resolvedProduct.images = arr;
    }

    const statusVal = payload.product_status !== undefined ? payload.product_status : payload.status;
    if (statusVal !== undefined) {
      resolvedProduct.product_status = statusVal;
      resolvedProduct.status = statusVal;
    }

    const priceVal = payload.product_price !== undefined ? payload.product_price : payload.price;
    if (priceVal !== undefined) {
      resolvedProduct.product_price = priceVal;
      resolvedProduct.price = priceVal;
    }

    const stockVal = payload.product_stock_quantity !== undefined ? payload.product_stock_quantity : payload.stock;
    if (stockVal !== undefined) {
      resolvedProduct.product_stock_quantity = stockVal;
      resolvedProduct.stock = stockVal;
    }

    if (payload.attributes !== undefined || payload.category !== undefined || payload.subcategory !== undefined) {
      resolvedProduct.attributes = nextAttributes;
    }

    await resolvedProduct.save();

    dispatchSyncEvent('ProductUpdated', resolvedProduct.product_id);

    return {
      message: 'Product updated successfully',
      product: mapProductForResponse(resolvedProduct)
    };
  }

  async deleteProduct({ sellerId, shopId, productId }) {
    if (!shopId) {
      throw new AppError(400, 'shopId is required');
    }

    let product = await Product.findOneAndDelete({
      shopId,
      ...buildIdentifierFilter(productId)
    });

    if (!product) {
      if (sellerId) {
        const legacy = await Product.collection.findOne({
          sellerId,
          ...buildLegacyIdentifierFilter(productId)
        });

        if (legacy) {
          await Product.collection.deleteOne({ _id: legacy._id });
          product = legacy;
        }
      }
    }

    if (!product) {
      throw new AppError(404, 'Product not found');
    }

    dispatchSyncEvent('ProductDeleted', productId);

    return {
      message: 'Product deleted successfully'
    };
  }

  async changeProductStatus({ sellerId, shopId, productId, status }) {
    if (!shopId) {
      throw new AppError(400, 'shopId is required');
    }

    const product = await Product.findOne({
      shopId,
      ...buildIdentifierFilter(productId)
    });

    if (!product && sellerId) {
      const legacy = await Product.collection.findOne({
        sellerId,
        ...buildLegacyIdentifierFilter(productId)
      });

      if (legacy) {
        const nextAttributes = legacy.attributes && typeof legacy.attributes === 'object'
          ? { ...legacy.attributes }
          : {};

        if (normalizeText(legacy.category)) {
          nextAttributes.sellerType = normalizeText(legacy.category);
          nextAttributes.category = normalizeText(legacy.category);
        }

        if (normalizeText(legacy.subcategory)) {
          nextAttributes.sellerSubType = normalizeText(legacy.subcategory);
          nextAttributes.subcategory = normalizeText(legacy.subcategory);
        }

        await Product.collection.updateOne(
          { _id: legacy._id },
          {
            $set: {
              shopId,
              status,
              attributes: nextAttributes,
              updatedAt: new Date()
            },
            $unset: {
              sellerId: '',
              category: '',
              subcategory: ''
            }
          }
        );

        const migrated = await Product.findOne({ _id: legacy._id });
        return {
          message: 'Product status updated successfully',
          product: mapProductForResponse(migrated)
        };
      }
    }

    if (!product) {
      throw new AppError(404, 'Product not found');
    }

    product.status = status;
    await product.save();

    dispatchSyncEvent('ProductUpdated', productId);

    return {
      message: 'Product status updated successfully',
      product: mapProductForResponse(product)
    };
  }
}
