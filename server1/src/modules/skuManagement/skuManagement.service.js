import { AppError } from '../../shared/base/AppError.js';
import { Product } from '../product/product.model.js';
import { SkuManagement } from './skuManagement.model.js';
import { escapeRegex } from '../../shared/utils/regexHelper.js';
import { dispatchSyncEvent } from '../../shared/utils/eventDispatcher.js';

const normalizeText = (value) => String(value || '').trim();

const buildFallbackSku = (productId) => `SKU-${normalizeText(productId)}`;

const getLegacySku = (product) => {
  const attributes = product?.attributes && typeof product.attributes === 'object' ? product.attributes : {};
  return normalizeText(attributes.sku);
};

const buildRow = (product, record) => {
  const legacySku = getLegacySku(product);

  return {
    productId: product.product_id,
    productName: product.productName,
    productStatus: product.status,
    skuCode: normalizeText(record?.skuCode) || legacySku || buildFallbackSku(product.product_id),
    barcode: normalizeText(record?.barcode),
    hsnCode: normalizeText(record?.hsnCode),
    gtin: normalizeText(record?.gtin),
    internalReference: normalizeText(record?.internalReference),
    status: normalizeText(record?.status) || 'active',
    updatedBy: normalizeText(record?.updatedBy),
    updatedAt: record?.updatedAt || product.updatedAt,
    createdAt: record?.createdAt || product.createdAt
  };
};

export class SkuManagementService {
  async getRows({ shopId, filters = {} }) {
    if (!shopId) {
      throw new AppError(400, 'shopId is required');
    }

    const search = normalizeText(filters.search);
    const statusFilter = normalizeText(filters.status);

    const productQuery = { shopId };
    if (search) {
      const escaped = escapeRegex(search);
      productQuery.$or = [
        { product_id: { $regex: escaped, $options: 'i' } },
        { productName: { $regex: escaped, $options: 'i' } }
      ];
    }

    const products = await Product.find(productQuery)
      .select('product_id productName status attributes updatedAt createdAt')
      .sort({ updatedAt: -1 })
      .lean();

    const productIds = products.map((item) => item.product_id).filter(Boolean);

    const records = productIds.length
      ? await SkuManagement.find({ shopId, productId: { $in: productIds } }).lean()
      : [];

    const recordMap = new Map(records.map((item) => [item.productId, item]));

    let rows = products.map((product) => buildRow(product, recordMap.get(product.product_id)));

    if (statusFilter) {
      rows = rows.filter((row) => row.status === statusFilter);
    }

    if (search) {
      const loweredSearch = search.toLowerCase();
      rows = rows.filter((row) => {
        return (
          row.productId.toLowerCase().includes(loweredSearch) ||
          row.productName.toLowerCase().includes(loweredSearch) ||
          row.skuCode.toLowerCase().includes(loweredSearch) ||
          row.barcode.toLowerCase().includes(loweredSearch)
        );
      });
    }

    return {
      rows,
      total: rows.length
    };
  }

  async upsertByProductId({ shopId, sellerId, productId, payload = {} }) {
    if (!shopId) {
      throw new AppError(400, 'shopId is required');
    }

    const normalizedProductId = normalizeText(productId);
    if (!normalizedProductId) {
      throw new AppError(400, 'productId is required');
    }

    const product = await Product.findOne({ shopId, product_id: normalizedProductId }).lean();
    if (!product) {
      throw new AppError(404, 'Product not found for this shop');
    }

    const existingRecord = await SkuManagement.findOne({
      shopId,
      productId: normalizedProductId
    }).lean();

    const skuCode =
      normalizeText(payload.skuCode) ||
      normalizeText(existingRecord?.skuCode) ||
      getLegacySku(product) ||
      buildFallbackSku(normalizedProductId);

    const nextStatus = normalizeText(payload.status) || normalizeText(existingRecord?.status) || 'active';

    try {
      const updatedRecord = await SkuManagement.findOneAndUpdate(
        { shopId, productId: normalizedProductId },
        {
          $set: {
            skuCode,
            barcode: normalizeText(payload.barcode ?? existingRecord?.barcode),
            hsnCode: normalizeText(payload.hsnCode ?? existingRecord?.hsnCode),
            gtin: normalizeText(payload.gtin ?? existingRecord?.gtin),
            internalReference: normalizeText(payload.internalReference ?? existingRecord?.internalReference),
            status: nextStatus === 'inactive' ? 'inactive' : 'active',
            updatedBy: normalizeText(sellerId)
          }
        },
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
      ).lean();

      dispatchSyncEvent('ProductUpdated', normalizedProductId);

      return {
        message: 'SKU updated successfully',
        row: buildRow(product, updatedRecord)
      };
    } catch (error) {
      if (error?.code === 11000) {
        throw new AppError(409, 'SKU code already exists in this shop');
      }

      throw error;
    }
  }
}

