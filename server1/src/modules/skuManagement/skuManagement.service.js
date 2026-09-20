import { AppError } from '../../shared/base/AppError.js';
import { Product } from '../product/product.model.js';
import { SkuManagement } from './skuManagement.model.js';
import { escapeRegex } from '../../shared/utils/regexHelper.js';
import { dispatchSyncEvent } from '../../shared/utils/eventDispatcher.js';

const normalizeText = (value) => String(value || '').trim();

const buildFallbackSkuCode = (product_id) => `SKU-${normalizeText(product_id)}`;

const getLegacySkuCode = (product) => {
  const attributes = product?.attributes && typeof product.attributes === 'object' ? product.attributes : {};
  return normalizeText(attributes.sku);
};

const buildRow = (product, record) => {
  const legacy_sku_code = getLegacySkuCode(product);

  return {
    product_id: product.product_id,
    product_name: product.product_name,
    product_status: product.product_status || 'active',
    sku_code: normalizeText(record?.sku_code) || legacy_sku_code || buildFallbackSkuCode(product.product_id),
    barcode: normalizeText(record?.barcode),
    hsn_code: normalizeText(record?.hsn_code),
    gtin: normalizeText(record?.gtin),
    internal_reference: normalizeText(record?.internal_reference),
    status: normalizeText(record?.status) || 'active',
    updated_by: normalizeText(record?.updated_by),
    updatedAt: record?.updatedAt || product.updatedAt,
    createdAt: record?.createdAt || product.createdAt
  };
};

export class SkuManagementService {
  async getRows({ shop_id, filters = {} }) {
    if (!shop_id) {
      throw new AppError(400, 'shop_id is required');
    }

    const search = normalizeText(filters.search);
    const statusFilter = normalizeText(filters.status);

    const productQuery = { shop_id };
    if (search) {
      const escaped = escapeRegex(search);
      productQuery.$or = [
        { product_id: { $regex: escaped, $options: 'i' } },
        { product_name: { $regex: escaped, $options: 'i' } }
      ];
    }

    const products = await Product.find(productQuery)
      .select('product_id product_name product_status attributes updatedAt createdAt')
      .sort({ updatedAt: -1 })
      .lean();

    const product_ids = products.map((item) => item.product_id).filter(Boolean);

    const records = product_ids.length
      ? await SkuManagement.find({
          shop_id,
          product_id: { $in: product_ids }
        }).lean()
      : [];

    const recordMap = new Map(records.map((item) => [item.product_id, item]));

    let rows = products.map((product) => buildRow(product, recordMap.get(product.product_id)));

    if (statusFilter) {
      rows = rows.filter((row) => row.status === statusFilter);
    }

    if (search) {
      const loweredSearch = search.toLowerCase();
      rows = rows.filter((row) => {
        return (
          row.product_id.toLowerCase().includes(loweredSearch) ||
          row.product_name.toLowerCase().includes(loweredSearch) ||
          row.sku_code.toLowerCase().includes(loweredSearch) ||
          row.barcode.toLowerCase().includes(loweredSearch)
        );
      });
    }

    return {
      rows,
      total: rows.length
    };
  }

  async upsertByProductId({ shop_id, seller_id, product_id, payload = {} }) {
    if (!shop_id) {
      throw new AppError(400, 'shop_id is required');
    }

    const normalized_product_id = normalizeText(product_id);
    if (!normalized_product_id) {
      throw new AppError(400, 'product_id is required');
    }

    const product = await Product.findOne({
      shop_id,
      product_id: normalized_product_id
    }).lean();
    if (!product) {
      throw new AppError(404, 'Product not found for this shop');
    }

    const existingRecord = await SkuManagement.findOne({
      shop_id,
      product_id: normalized_product_id
    }).lean();

    const sku_code =
      normalizeText(payload.sku_code) ||
      normalizeText(existingRecord?.sku_code) ||
      getLegacySkuCode(product) ||
      buildFallbackSkuCode(normalized_product_id);

    const nextStatus = normalizeText(payload.status) || normalizeText(existingRecord?.status) || 'active';

    try {
      const updatedRecord = await SkuManagement.findOneAndUpdate(
        { shop_id, product_id: normalized_product_id },
        {
          $set: {
            sku_code,
            barcode: normalizeText(payload.barcode ?? existingRecord?.barcode),
            hsn_code: normalizeText(payload.hsn_code ?? existingRecord?.hsn_code),
            gtin: normalizeText(payload.gtin ?? existingRecord?.gtin),
            internal_reference: normalizeText(payload.internal_reference ?? existingRecord?.internal_reference),
            status: nextStatus === 'inactive' ? 'inactive' : 'active',
            updated_by: normalizeText(seller_id)
          }
        },
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
      ).lean();

      dispatchSyncEvent('ProductUpdated', normalized_product_id);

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
