import { AppError } from '../../shared/base/AppError.js';
import { Product } from '../product/product.model.js';
import { PriceInventoryManagement } from './priceInventoryManagement.model.js';
import { dispatchSyncEvent } from '../../shared/utils/eventDispatcher.js';
import { escapeRegex } from '../../shared/utils/regexHelper.js';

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
    payload.inventory_available_quantity ?? payload.availableStock ?? existing.inventory_available_quantity ?? existing.availableStock,
    0,
    0
  );
  const reserved = clampNumber(
    payload.inventory_reserved_quantity ?? payload.reservedStock ?? existing.inventory_reserved_quantity ?? existing.reservedStock,
    0,
    0
  );
  const reorder = clampNumber(
    payload.inventory_reorder_level ?? payload.reorderLevel ?? existing.inventory_reorder_level ?? existing.reorderLevel,
    0,
    0
  );

  return {
    inventory_available_quantity: available,
    availableStock: available,
    inventory_reserved_quantity: reserved,
    reservedStock: reserved,
    incomingStock: clampNumber(payload.incomingStock ?? existing.incomingStock, 0, 0),
    inventory_reorder_level: reorder,
    reorderLevel: reorder,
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

  if (inventory.availableStock <= 0) {
    return 'out_of_stock';
  }

  return 'active';
};

const buildRow = (product, record) => {
  const pricing = record?.pricing || {};
  const inventory = record?.inventory || {};

  return {
    productId: product.product_id,
    productName: product.productName,
    productStatus: product.status,
    productImages: Array.isArray(product.images) ? product.images : [],
    productUpdatedAt: product.updatedAt,
    pricing: normalizePricing(pricing),
    inventory: normalizeInventory(inventory),
    status: record?.status || (toNumber(inventory.availableStock, 0) <= 0 ? 'out_of_stock' : 'inactive'),
    updatedBy: record?.updatedBy || '',
    updatedAt: record?.updatedAt || product.updatedAt,
    createdAt: record?.createdAt || product.createdAt
  };
};

export class PriceInventoryManagementService {
  async getRows({ shopId, filters = {} }) {
    if (!shopId) {
      throw new AppError(400, 'shopId is required');
    }

    const search = String(filters.search || '').trim();
    const statusFilter = String(filters.status || '').trim();

    const productQuery = { shopId };
    if (search) {
      const escaped = escapeRegex(search);
      productQuery.$or = [
        { product_id: { $regex: escaped, $options: 'i' } },
        { productName: { $regex: escaped, $options: 'i' } }
      ];
    }

    const products = await Product.find(productQuery)
      .select('product_id productName status images updatedAt createdAt')
      .sort({ updatedAt: -1 })
      .lean();

    const productIds = products.map((item) => item.product_id).filter(Boolean);

    const records = productIds.length > 0
      ? await PriceInventoryManagement.find({ shopId, productId: { $in: productIds } }).lean()
      : [];

    const recordMap = new Map(records.map((item) => [item.productId, item]));

    let rows = products.map((product) => buildRow(product, recordMap.get(product.product_id)));

    if (statusFilter) {
      rows = rows.filter((row) => row.status === statusFilter);
    }

    return {
      rows,
      total: rows.length
    };
  }

  async upsertByProductId({ shopId, sellerId, productId, payload }) {
    if (!shopId) {
      throw new AppError(400, 'shopId is required');
    }

    const normalizedProductId = String(productId || '').trim();
    if (!normalizedProductId) {
      throw new AppError(400, 'productId is required');
    }

    const product = await Product.findOne({ shopId, product_id: normalizedProductId }).lean();
    if (!product) {
      throw new AppError(404, 'Product not found for this shop');
    }

    const existingRecord = await PriceInventoryManagement.findOne({
      shopId,
      productId: normalizedProductId
    }).lean();

    const pricing = normalizePricing(payload.pricing, existingRecord?.pricing);
    const inventory = normalizeInventory(payload.inventory, existingRecord?.inventory);
    const status = deriveStatus({ explicitStatus: payload.status, inventory });

    const updatedRecord = await PriceInventoryManagement.findOneAndUpdate(
      { shopId, productId: normalizedProductId },
      {
        $set: {
          pricing,
          inventory,
          status,
          updatedBy: sellerId || ''
        }
      },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    ).lean();

    dispatchSyncEvent('ProductUpdated', normalizedProductId);

    return {
      message: 'Price and inventory updated successfully',
      row: buildRow(product, updatedRecord)
    };
  }
}
