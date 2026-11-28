import crypto from 'node:crypto';
import { AppError } from '../../shared/base/AppError.js';
import { Product } from '../product/product.model.js';
import { SkuManagement } from './skuManagement.model.js';
import { escapeRegex } from '../../shared/utils/regexHelper.js';
import { dispatchSyncEvent } from '../../shared/utils/eventDispatcher.js';
import { buildPaginationMeta, parsePaginationParams } from '../../utils/apiHelpers.js';
import { delByPrefix, withCache } from '../../utils/cacheService.js';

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
    const pagination = parsePaginationParams(filters, { defaultLimit: 20, maxLimit: 100 });
    const filterHash = crypto
      .createHash('sha1')
      .update(JSON.stringify({
        search,
        status: statusFilter,
        page: pagination.enabled ? pagination.page : 0,
        limit: pagination.enabled ? pagination.limit : 0
      }))
      .digest('hex')
      .slice(0, 12);

    const fetcher = async () => {
      const productQuery = { shop_id };
      if (search) {
        const escaped = escapeRegex(search);
        productQuery.$or = [
          { product_id: { $regex: escaped, $options: 'i' } },
          { product_name: { $regex: escaped, $options: 'i' } }
        ];
      }

      const canDbPaginate = pagination.enabled && !statusFilter && !search;
      let productsQuery = Product.find(productQuery)
        .select('product_id product_name product_status attributes updatedAt createdAt')
        .sort({ updatedAt: -1 });

      if (canDbPaginate) {
        productsQuery = productsQuery.skip(pagination.skip).limit(pagination.limit);
      }

      const [products, dbTotal] = await Promise.all([
        productsQuery.lean(),
        canDbPaginate ? Product.countDocuments(productQuery) : Promise.resolve(null)
      ]);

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

      if (pagination.enabled) {
        const total = canDbPaginate ? dbTotal : rows.length;
        const pagedRows = canDbPaginate ? rows : rows.slice(pagination.skip, pagination.skip + pagination.limit);
        return {
          rows: pagedRows,
          total,
          pagination: buildPaginationMeta({ page: pagination.page, limit: pagination.limit, total })
        };
      }

      return {
        rows,
        total: rows.length
      };
    };

    if (search) {
      return fetcher();
    }

    return withCache(`seller1:v1:sku:shop:${shop_id}:h:${filterHash}`, 30, fetcher);
  }

  async upsertByProductId({ shop_id, seller_id, product_id, payload = {} }) {
    if (!shop_id) {
      throw new AppError(400, 'shop_id is required');
    }

    const normalized_product_id = normalizeText(product_id);
    if (!normalized_product_id) {
      throw new AppError(400, 'product_id is required');
    }

    const [product, existingRecord] = await Promise.all([
      Product.findOne({
        shop_id,
        product_id: normalized_product_id
      })
        .select('product_id product_name product_status attributes updatedAt createdAt')
        .lean(),
      SkuManagement.findOne({
        shop_id,
        product_id: normalized_product_id
      }).lean()
    ]);

    if (!product) {
      throw new AppError(404, 'Product not found for this shop');
    }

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

      await Promise.allSettled([
        delByPrefix(`seller1:v1:sku:shop:${shop_id}:`),
        delByPrefix(`seller1:v1:products:shop:${shop_id}:`)
      ]);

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
