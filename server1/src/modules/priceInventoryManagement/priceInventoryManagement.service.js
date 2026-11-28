import crypto from 'node:crypto';
import { AppError } from '../../shared/base/AppError.js';
import { Product } from '../product/product.model.js';
import { PriceInventoryManagement } from './priceInventoryManagement.model.js';
import { dispatchSyncEvent } from '../../shared/utils/eventDispatcher.js';
import { escapeRegex } from '../../shared/utils/regexHelper.js';
import { buildPaginationMeta, parsePaginationParams } from '../../utils/apiHelpers.js';
import { delByPrefix, delCached, withCache } from '../../utils/cacheService.js';

const toNumber = (value, fallback = 0) => {
  const next = Number(value);
  return Number.isFinite(next) ? next : fallback;
};

const clampNumber = (value, min = 0, fallback = 0) => {
  const numeric = toNumber(value, fallback);
  return numeric < min ? min : numeric;
};

const sanitizeCurrency = (value) => {
  const normalized = String(value || 'INR').trim().toUpperCase();
  return normalized || 'INR';
};

const normalizePricing = (payload = {}, existing = {}) => ({
  currency: sanitizeCurrency(payload.currency ?? existing.currency ?? 'INR'),
  listPrice: clampNumber(payload.listPrice ?? existing.listPrice, 0, 0),
  salePrice: clampNumber(payload.salePrice ?? existing.salePrice, 0, 0),
  costPrice: clampNumber(payload.costPrice ?? existing.costPrice, 0, 0),
  taxRate: clampNumber(payload.taxRate ?? existing.taxRate, 0, 0),
  discountType: ['none', 'percentage', 'flat'].includes(payload.discountType)
    ? payload.discountType
    : existing.discountType || 'none',
  discountValue: clampNumber(payload.discountValue ?? existing.discountValue, 0, 0)
});

const normalizeInventory = (payload = {}, existing = {}) => {
  const minOrderQty = clampNumber(payload.minOrderQty ?? existing.minOrderQty, 1, 1);
  const maxOrderQty = clampNumber(payload.maxOrderQty ?? existing.maxOrderQty, 0, 0);
  const available = clampNumber(
    payload.inventory_available_quantity ?? existing.inventory_available_quantity,
    0,
    0
  );
  const reserved = clampNumber(
    payload.inventory_reserved_quantity ?? existing.inventory_reserved_quantity,
    0,
    0
  );
  const reorder = clampNumber(
    payload.inventory_reorder_level ?? existing.inventory_reorder_level,
    0,
    0
  );

  return {
    inventory_available_quantity: available,
    inventory_reserved_quantity: reserved,
    incomingStock: clampNumber(payload.incomingStock ?? existing.incomingStock, 0, 0),
    inventory_reorder_level: reorder,
    safetyStock: clampNumber(payload.safetyStock ?? existing.safetyStock, 0, 0),
    allowBackorder: typeof payload.allowBackorder === 'boolean'
      ? payload.allowBackorder
      : Boolean(existing.allowBackorder),
    minOrderQty,
    maxOrderQty: maxOrderQty > 0 && maxOrderQty < minOrderQty ? minOrderQty : maxOrderQty
  };
};

const deriveStatus = ({ explicitStatus, inventory }) => {
  if (explicitStatus && ['active', 'inactive', 'out_of_stock', 'preorder'].includes(explicitStatus)) {
    return explicitStatus;
  }

  if (inventory.inventory_available_quantity <= 0) {
    return 'out_of_stock';
  }

  return 'active';
};

const buildRow = (product, record) => {
  const pricing = record?.pricing || {};
  const inventory = record?.inventory || {};
  const normalizedInventory = normalizeInventory(inventory);

  return {
    product_id: product.product_id,
    product_name: product.product_name || '',
    product_status: product.product_status || 'active',
    product_images: Array.isArray(product.product_images) ? product.product_images : [],
    product_updated_at: product.updatedAt,
    pricing: normalizePricing(pricing),
    inventory: normalizedInventory,
    status: record?.status || (toNumber(normalizedInventory.inventory_available_quantity, 0) <= 0 ? 'out_of_stock' : 'inactive'),
    updated_by: record?.updated_by || '',
    updated_at: record?.updatedAt || product.updatedAt,
    created_at: record?.createdAt || product.createdAt
  };
};

export class PriceInventoryManagementService {
  async getRows({ shop_id, filters = {} }) {
    if (!shop_id) {
      throw new AppError(400, 'shop_id is required');
    }

    const search = String(filters.search || '').trim();
    const statusFilter = String(filters.status || '').trim();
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
        productQuery.$and = [
          {
            $or: [
              { product_id: { $regex: escaped, $options: 'i' } },
              { product_name: { $regex: escaped, $options: 'i' } }
            ]
          }
        ];
      }

      const canDbPaginate = pagination.enabled && !statusFilter;
      let productsQuery = Product.find(productQuery)
        .select('product_id product_name product_status product_images updatedAt createdAt')
        .sort({ updatedAt: -1 });

      if (canDbPaginate) {
        productsQuery = productsQuery.skip(pagination.skip).limit(pagination.limit);
      }

      const [products, dbTotal] = await Promise.all([
        productsQuery.lean(),
        canDbPaginate ? Product.countDocuments(productQuery) : Promise.resolve(null)
      ]);

      const product_ids = products.map((item) => item.product_id).filter(Boolean);

      const records = product_ids.length > 0
        ? await PriceInventoryManagement.find({
            shop_id,
            product_id: { $in: product_ids }
          }).lean()
        : [];

      const recordMap = new Map(records.map((item) => [item.product_id, item]));
      let rows = products.map((product) => buildRow(product, recordMap.get(product.product_id)));

      if (statusFilter) {
        rows = rows.filter((row) => row.status === statusFilter);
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

    return withCache(`seller1:v1:price-inv:shop:${shop_id}:h:${filterHash}`, 30, fetcher);
  }

  async upsertByProductId({ shop_id, seller_id, product_id, payload }) {
    if (!shop_id) {
      throw new AppError(400, 'shop_id is required');
    }

    const normalized_product_id = String(product_id || '').trim();
    if (!normalized_product_id) {
      throw new AppError(400, 'product_id is required');
    }

    const [product, existingRecord] = await Promise.all([
      Product.findOne({
        shop_id,
        product_id: normalized_product_id
      })
        .select('product_id product_name product_status product_images updatedAt createdAt')
        .lean(),
      PriceInventoryManagement.findOne({
        shop_id,
        product_id: normalized_product_id
      }).lean()
    ]);

    if (!product) {
      throw new AppError(404, 'Product not found for this shop');
    }

    const pricing = normalizePricing(payload.pricing, existingRecord?.pricing);
    const inventory = normalizeInventory(payload.inventory, existingRecord?.inventory);
    const status = deriveStatus({ explicitStatus: payload.status, inventory });

    const updatedRecord = await PriceInventoryManagement.findOneAndUpdate(
      {
        shop_id,
        product_id: normalized_product_id
      },
      {
        $set: {
          shop_id,
          product_id: normalized_product_id,
          pricing,
          inventory,
          status,
          updated_by: seller_id || ''
        }
      },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    ).lean();

    await Promise.allSettled([
      delByPrefix(`seller1:v1:price-inv:shop:${shop_id}:`),
      delByPrefix(`seller1:v1:products:shop:${shop_id}:`),
      seller_id ? delCached(`seller1:v1:dashboard:seller:${seller_id}`) : Promise.resolve()
    ]);

    dispatchSyncEvent('ProductUpdated', normalized_product_id);

    return {
      message: 'Price and inventory updated successfully',
      row: buildRow(product, updatedRecord)
    };
  }
}
