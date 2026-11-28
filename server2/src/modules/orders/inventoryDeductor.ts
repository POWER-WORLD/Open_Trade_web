import mongoose from 'mongoose';

import { authConfig } from '../../config/auth.config';
import { logger } from '../../config/logger';
import { urlsConfig } from '../../config/urls.config';

export type InventoryDeductItem = {
  product_id: string;
  order_item_quantity: number;
};

export type InventoryDeductResult = {
  success: boolean;
  message?: string;
  failedItems?: Array<{
    product_id: string;
    requested: number;
    inventory_available_quantity?: number;
    reason?: string;
  }>;
};

type DeductSuccessRecord = {
  product_id: string;
  qty: number;
  usedInventoryCollection: boolean;
};

/**
 * Atomically deducts inventory for one or more products in shared MongoDB,
 * rolling back any decrements if a later/sibling item fails validation,
 * and failing closed if the seller backend fallback is unreachable.
 */
export async function deductSellerInventory(items: InventoryDeductItem[]): Promise<InventoryDeductResult> {
  const normalizedItems = items
    .map((item) => ({
      product_id: String(item.product_id || '').trim(),
      qty: Math.max(1, Number(item.order_item_quantity) || 1),
    }))
    .filter((item) => item.product_id.length > 0);

  if (normalizedItems.length === 0) {
    return { success: true };
  }

  const db = mongoose.connection.db;
  if (db) {
    const deducted: DeductSuccessRecord[] = [];
    try {
      const productIds = normalizedItems.map((i) => i.product_id);
      const [invDocs, prodDocs] = await Promise.all([
        db.collection('price_inventory_management').find({ product_id: { $in: productIds } }).toArray(),
        db.collection('products').find({ product_id: { $in: productIds } }, { projection: { product_id: 1, product_stock_quantity: 1 } }).toArray(),
      ]);

      const invMap = new Map<string, any>(invDocs.map((doc: any) => [String(doc.product_id), doc]));
      const prodMap = new Map<string, any>(prodDocs.map((doc: any) => [String(doc.product_id), doc]));

      const outcomes = await Promise.all(
        normalizedItems.map(async ({ product_id, qty }) => {
          const currentInv = invMap.get(product_id);
          if (!currentInv) {
            const prod = prodMap.get(product_id);
            const stock = prod?.product_stock_quantity ?? 100;
            if (stock >= qty) {
              return { product_id, qty, success: true, usedInventoryCollection: false };
            }
            return {
              product_id,
              qty,
              success: false,
              usedInventoryCollection: false,
              inventory_available_quantity: stock,
              reason: 'Insufficient stock in catalog',
            };
          }

          const updatedInvResult = await db.collection('price_inventory_management').findOneAndUpdate(
            {
              product_id,
              'inventory.inventory_available_quantity': { $gte: qty },
            },
            {
              $inc: { 'inventory.inventory_available_quantity': -qty },
              $set: { inventory_updated_at: new Date(), updatedAt: new Date() },
            },
            { returnDocument: 'after' },
          );

          const updatedInv = (updatedInvResult as any)?.value ?? updatedInvResult;
          if (!updatedInv) {
            const currentStock = currentInv.inventory?.inventory_available_quantity ?? 0;
            return {
              product_id,
              qty,
              success: false,
              usedInventoryCollection: true,
              inventory_available_quantity: currentStock,
              reason: `Insufficient stock for item. Available: ${currentStock}, requested: ${qty}`,
            };
          }

          deducted.push({ product_id, qty, usedInventoryCollection: true });
          const remainingStock = updatedInv?.inventory?.inventory_available_quantity ?? 0;
          if (remainingStock <= 0) {
            await db.collection('price_inventory_management').updateOne(
              { product_id },
              { $set: { status: 'out_of_stock', inventory_status: 'out_of_stock', inventory_updated_at: new Date() } },
            );
          }

          return { product_id, qty, success: true, usedInventoryCollection: true };
        }),
      );

      const failed = outcomes.filter((r) => !r.success);
      if (failed.length > 0) {
        // Roll back any successful decrements in this batch
        await Promise.allSettled(
          deducted
            .filter((d) => d.usedInventoryCollection)
            .map((d) =>
              db.collection('price_inventory_management').updateOne(
                { product_id: d.product_id },
                {
                  $inc: { 'inventory.inventory_available_quantity': d.qty },
                  $set: { status: 'active', inventory_status: 'in_stock', inventory_updated_at: new Date() },
                },
              ),
            ),
        );

        return {
          success: false,
          message: failed[0]?.reason || 'Insufficient inventory available',
          failedItems: failed.map((f) => ({
            product_id: f.product_id,
            requested: f.qty,
            ...(f.inventory_available_quantity !== undefined ? { inventory_available_quantity: f.inventory_available_quantity } : {}),
            ...(f.reason !== undefined ? { reason: f.reason } : {}),
          })),
        };
      }

      logger.info(`[Inventory Deduct] Directly deducted inventory for ${normalizedItems.length} items in shared MongoDB`);
      return { success: true };
    } catch (dbError: any) {
      // Roll back if partial decrements occurred before an unexpected DB error
      if (deducted.length > 0) {
        await Promise.allSettled(
          deducted.map((d) =>
            db.collection('price_inventory_management').updateOne(
              { product_id: d.product_id },
              { $inc: { 'inventory.inventory_available_quantity': d.qty } },
            ),
          ),
        );
      }
      logger.warn(`[Inventory Deduct] Direct DB decrement error: ${dbError.message}, attempting HTTP fallback`);
    }
  }

  // Fallback HTTP call to seller backend (fail-closed on network/HTTP failure)
  const sellerBackendUrl = (urlsConfig.backend?.seller || process.env.SELLER_BACKEND_URL || 'http://localhost:5001').replace(/\/+$/, '');
  const url = `${sellerBackendUrl}/api/internal/inventory/deduct`;
  const internalKey = (authConfig.internalServiceKeys?.seller || process.env.SELLER_INTERNAL_API_KEY || 'openedtrade-internal-service-key-2026').replace(/^["']|["']$/g, '').trim();

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-internal-service-key': internalKey,
      },
      body: JSON.stringify({
        items: normalizedItems.map((i) => ({
          product_id: i.product_id,
          quantity: i.qty,
          order_item_quantity: i.qty,
        })),
      }),
      signal: AbortSignal.timeout(3000),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      logger.warn(`[Inventory Deduct] Fallback HTTP failed (${response.status}): ${errText}`);
      return { success: false, message: `Failed to reserve inventory (${response.status}): ${errText || 'Seller service error'}` };
    }

    const resJson = (await response.json()) as any;
    if (resJson.status === 'partial' || Array.isArray(resJson.data)) {
      const failed = (resJson.data || []).filter((r: any) => !r.success);
      if (failed.length > 0) {
        return {
          success: false,
          message: failed[0]?.reason || 'Insufficient inventory available',
          failedItems: failed,
        };
      }
    }

    return { success: true };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    logger.error(`[Inventory Deduct] Error calling seller inventory fallback (failing closed): ${msg}`);
    return {
      success: false,
      message: 'Unable to verify and reserve product inventory right now. Please retry shortly.',
    };
  }
}
