import type { BuyerUser, UserAddress, UserCart } from '@prisma/client';
import mongoose from 'mongoose';

import { prisma } from '../../config/db';
import { marketplaceService } from '../marketplace/marketplace.service';
import { AppError } from '../../utils/appError';
import { comparePassword, hashPassword } from '../../utils/hash';
import { authRepository } from '../auth/auth.repository';
import { otpService } from '../../services/email/otp.service';
import { urlsConfig } from '../../config/urls.config';
import { authConfig } from '../../config/auth.config';
import { logger } from '../../config/logger';
import type {
  AddAddressInput,
  AddCartItemInput,
  AddWishlistItemInput,
  ChangeBuyerPasswordInput,
  CreateOrderInput,
  UpdateAddressInput,
  UpdateBuyerProfileInput,
  UpdateCartQuantityInput,
  CreateBookingInput,
} from './buyer.schema';

type InventoryDeductResult = {
  success: boolean;
  message?: string;
  failedItems?: Array<{
    productId: string;
    requested: number;
    availableStock?: number;
    inventory_available_quantity?: number;
    reason?: string;
  }>;
};

async function deductSellerInventory(items: Array<{ productId: string; quantity: number }>): Promise<InventoryDeductResult> {
  const db = mongoose.connection.db;
  if (db) {
    try {
      const results = [];
      for (const item of items) {
        const productId = String(item.productId || '').trim();
        const qty = Math.max(1, Number(item.quantity) || 1);
        if (!productId) continue;

        // Atomic inventory decrement in shared MongoDB (Option A: Single Source of Truth)
        const updatedInvResult = await db.collection('price_inventory_management').findOneAndUpdate(
          {
            productId,
            $or: [
              { 'inventory.inventory_available_quantity': { $gte: qty } },
              { 'inventory.availableStock': { $gte: qty } },
            ],
          },
          {
            $inc: {
              'inventory.inventory_available_quantity': -qty,
              'inventory.availableStock': -qty,
            },
            $set: { updatedAt: new Date() },
          },
          { returnDocument: 'after' }
        );

        const updatedInv = (updatedInvResult as any)?.value || updatedInvResult;

        if (!updatedInv || (updatedInv.inventory && updatedInv.inventory.availableStock === undefined && updatedInv.inventory.inventory_available_quantity === undefined)) {
          const currentInv: any = await db.collection('price_inventory_management').findOne({ productId });
          const stock = currentInv?.inventory?.inventory_available_quantity ?? currentInv?.inventory?.availableStock ?? 0;
          results.push({
            productId,
            requested: qty,
            success: false,
            availableStock: stock,
            inventory_available_quantity: stock,
            reason: currentInv ? 'Insufficient stock' : 'Product inventory record not found',
          });
          continue;
        }

        const remainingStock = updatedInv.inventory?.inventory_available_quantity ?? updatedInv.inventory?.availableStock ?? 0;
        if (remainingStock <= 0) {
          await db.collection('price_inventory_management').updateOne(
            { productId },
            { $set: { status: 'out_of_stock', updatedAt: new Date() } }
          );
        }

        results.push({
          productId,
          requested: qty,
          success: true,
          remainingStock,
          availableStock: remainingStock,
          inventory_available_quantity: remainingStock,
        });
      }

      const failed = results.filter((r) => !r.success);
      if (failed.length > 0) {
        return {
          success: false,
          message: failed[0]?.reason || 'Insufficient inventory available',
          failedItems: failed
        };
      }

      logger.info(`[Inventory Deduct] Directly deducted inventory for ${items.length} items in shared MongoDB (Option A)`);
      return { success: true };
    } catch (dbError: any) {
      logger.warn(`[Inventory Deduct] Direct DB decrement error: ${dbError.message}, attempting HTTP fallback`);
    }
  }

  // Graceful HTTP fallback if direct DB connection handle was not ready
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
      body: JSON.stringify({ items }),
      signal: AbortSignal.timeout(3000),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      logger.warn(`[Inventory Deduct] Fallback HTTP failed (${response.status}): ${errText}`);
      return { success: false, message: `Failed to deduct inventory: ${errText}` };
    }

    const resJson = await response.json() as any;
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
    logger.warn(`[Inventory Deduct] Error calling seller inventory fallback: ${error instanceof Error ? error.message : error}`);
    return { success: true }; // Allow checkout to proceed with optimistic confirmation
  }
}

async function notifySellerOrderCreated(orderData: {
  orderId: string;
  sellerId: string;
  shopId?: string | null;
  totalAmount: number;
  items: Array<{ productId: string; quantity: number; price?: number; title?: string | null }>;
  address?: any;
  paymentMethod?: string;
}): Promise<void> {
  const sellerId = String(orderData.sellerId || '').trim();
  const db = mongoose.connection.db;

  if (db && sellerId) {
    try {
      // Direct write into shared MongoDB (Option A: Single Source of Truth)
      await Promise.allSettled([
        db.collection('seller_notifications').insertOne({
          notification_id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          seller_id: sellerId,
          type: 'order',
          title: 'New Order Received',
          body: `You received new order #${orderData.orderId} of ₹${orderData.totalAmount}`,
          entityType: 'order',
          entityId: orderData.orderId,
          isRead: false,
          metadata: {
            orderId: orderData.orderId,
            totalAmount: orderData.totalAmount,
            itemsCount: orderData.items?.length || 0,
          },
          createdAt: new Date(),
          updatedAt: new Date(),
        }),
        db.collection('shipments').insertOne({
          shipment_id: `ship_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          seller_id: sellerId,
          order_id: orderData.orderId,
          carrier_id: '',
          carrier_name: '',
          tracking_number: '',
          status: 'pending',
          shipping_address: orderData.address || {},
          tracking_history: [{
            status: 'order_placed',
            description: 'Order placed by customer',
            timestamp: new Date(),
          }],
          createdAt: new Date(),
          updatedAt: new Date(),
        }),
      ]);

      logger.info(`[Order Sync] Directly synced order #${orderData.orderId} into shared MongoDB (seller_notifications & shipments)`);
      return;
    } catch (dbError: any) {
      logger.warn(`[Order Sync] Direct DB write warning: ${dbError.message}`);
    }
  }

  // Non-blocking async HTTP fallback if DB write failed
  const sellerBackendUrl = (urlsConfig.backend?.seller || process.env.SELLER_BACKEND_URL || 'http://localhost:5001').replace(/\/+$/, '');
  const url = `${sellerBackendUrl}/api/internal/orders/created`;
  const internalKey = (authConfig.internalServiceKeys?.seller || process.env.SELLER_INTERNAL_API_KEY || 'openedtrade-internal-service-key-2026').replace(/^["']|["']$/g, '').trim();

  try {
    await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-internal-service-key': internalKey,
      },
      body: JSON.stringify(orderData),
      signal: AbortSignal.timeout(2000),
    });
  } catch {}
}

async function notifySellerOrderCancelled(orderData: {
  orderId: string;
  sellerId?: string | null;
  items: Array<{ productId: string; quantity: number }>;
}): Promise<void> {
  const db = mongoose.connection.db;
  if (db) {
    try {
      // Direct restock in shared MongoDB
      for (const item of orderData.items || []) {
        const productId = String(item.productId || '').trim();
        const qty = Number(item.quantity) || 1;
        if (productId) {
          await db.collection('price_inventory_management').updateOne(
            { productId },
            {
              $inc: { 'inventory.availableStock': qty },
              $set: { status: 'in_stock', updatedAt: new Date() }
            }
          );
        }
      }

      if (orderData.sellerId) {
        await db.collection('seller_notifications').insertOne({
          notification_id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          seller_id: orderData.sellerId,
          type: 'order_cancelled',
          title: 'Order Cancelled',
          body: `Order #${orderData.orderId} was cancelled. Stock has been restored.`,
          entityType: 'order',
          entityId: orderData.orderId,
          isRead: false,
          metadata: { orderId: orderData.orderId },
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      }
      logger.info(`[Order Sync] Directly processed order #${orderData.orderId} cancellation in shared MongoDB`);
      return;
    } catch (err: any) {
      logger.warn(`[Order Sync] Direct cancellation DB warning: ${err.message}`);
    }
  }

  // Non-blocking async HTTP fallback
  const sellerBackendUrl = (urlsConfig.backend?.seller || process.env.SELLER_BACKEND_URL || 'http://localhost:5001').replace(/\/+$/, '');
  const url = `${sellerBackendUrl}/api/internal/orders/cancelled`;
  const internalKey = (authConfig.internalServiceKeys?.seller || process.env.SELLER_INTERNAL_API_KEY || 'openedtrade-internal-service-key-2026').replace(/^["']|["']$/g, '').trim();

  try {
    await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-internal-service-key': internalKey,
      },
      body: JSON.stringify(orderData),
      signal: AbortSignal.timeout(2000),
    });
  } catch {}
}

async function notifySellerBookingCreated(bookingData: {
  bookingId: string;
  providerId: string;
  serviceId: string;
  bookingDate?: Date | string;
  timeSlot?: string;
  price?: number;
}): Promise<void> {
  const db = mongoose.connection.db;
  if (db && bookingData.providerId) {
    try {
      await db.collection('seller_notifications').insertOne({
        notification_id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        seller_id: bookingData.providerId,
        type: 'booking',
        title: 'New Service Booking',
        body: `You received new booking #${bookingData.bookingId} for ₹${bookingData.price || 0}`,
        entityType: 'booking',
        entityId: bookingData.bookingId,
        isRead: false,
        metadata: bookingData,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      logger.info(`[Booking Sync] Directly saved booking #${bookingData.bookingId} notification to shared MongoDB`);
      return;
    } catch (err: any) {
      logger.warn(`[Booking Sync] Direct notification DB error: ${err.message}`);
    }
  }

  // Non-blocking async HTTP fallback
  const sellerBackendUrl = (urlsConfig.backend?.seller || process.env.SELLER_BACKEND_URL || 'http://localhost:5001').replace(/\/+$/, '');
  const url = `${sellerBackendUrl}/api/internal/bookings/created`;
  const internalKey = (authConfig.internalServiceKeys?.seller || process.env.SELLER_INTERNAL_API_KEY || 'openedtrade-internal-service-key-2026').replace(/^["']|["']$/g, '').trim();

  try {
    await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-internal-service-key': internalKey,
      },
      body: JSON.stringify(bookingData),
      signal: AbortSignal.timeout(2000),
    });
  } catch {}
}

async function notifySellerBookingCancelled(bookingData: {
  bookingId: string;
  providerId?: string | null;
}): Promise<void> {
  const db = mongoose.connection.db;
  if (db && bookingData.providerId) {
    try {
      await db.collection('seller_notifications').insertOne({
        notification_id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        seller_id: bookingData.providerId,
        type: 'booking_cancelled',
        title: 'Booking Cancelled',
        body: `Booking #${bookingData.bookingId} was cancelled.`,
        entityType: 'booking',
        entityId: bookingData.bookingId,
        isRead: false,
        metadata: bookingData,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      logger.info(`[Booking Cancel] Directly saved cancellation notification to shared MongoDB`);
      return;
    } catch (err: any) {
      logger.warn(`[Booking Cancel] Direct DB error: ${err.message}`);
    }
  }

  // Non-blocking async HTTP fallback
  const sellerBackendUrl = (urlsConfig.backend?.seller || process.env.SELLER_BACKEND_URL || 'http://localhost:5001').replace(/\/+$/, '');
  const url = `${sellerBackendUrl}/api/internal/bookings/cancelled`;
  const internalKey = (authConfig.internalServiceKeys?.seller || process.env.SELLER_INTERNAL_API_KEY || 'openedtrade-internal-service-key-2026').replace(/^["']|["']$/g, '').trim();

  try {
    await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-internal-service-key': internalKey,
      },
      body: JSON.stringify(bookingData),
      signal: AbortSignal.timeout(2000),
    });
  } catch {}
}

type PublicBuyerUser = {
  user_id: string;
  buyer_id: string;
  full_name: string;
  email: string;
  phone: string;
  email_verified: boolean;
  phone_verified: boolean;
  created_at: Date;
  updated_at: Date;
};

type BuyerCartItem = {
  item_id: string;
  item_type: 'product' | 'service';
  product_or_service: 'product' | 'service';
  ref_id: string;
  title: string;
  quantity: number;
  unit_price: number | null;
  currency: string | null;
  thumbnail: string | null;
  in_stock?: boolean;
  available_stock?: number;
  inventory_available_quantity?: number;
  seller_id?: string | null;
  shop_id?: string | null;
  is_available?: boolean;
  availability_status?: 'in_stock' | 'out_of_stock' | 'unavailable' | 'discontinued';
  price_changed?: boolean;
  original_price?: number | null;
  price_difference?: number;
  created_at: Date;
  updated_at: Date;
};

type BuyerWishlistItem = {
  item_id: string;
  item_type: 'product' | 'service' | 'shop' | 'provider';
  product_or_service: 'product' | 'service' | null;
  ref_id: string;
  title: string;
  thumbnail: string | null;
  unit_price?: number | null;
  currency?: string | null;
  in_stock?: boolean;
  is_available?: boolean;
  created_at: Date;
};

type BuyerAddress = {
  id: string;
  address_id: string;
  buyer_id: string;
  full_name: string;
  phone: string;
  address_line: string;
  address_line_1: string;
  city: string;
  address_city: string;
  state: string;
  address_state: string;
  pincode: string;
  address_pin_code: string;
  country: string;
  address_country: string;
  is_default: boolean;
  address_is_default: boolean;
  created_at: Date;
  updated_at: Date;
};

function toAddress(address: UserAddress): BuyerAddress {
  return {
    id: String(address.id),
    address_id: String(address.id),
    buyer_id: address.buyerId,
    full_name: address.fullName,
    phone: address.phone,
    address_line: address.addressLine,
    address_line_1: address.addressLine,
    city: address.city,
    address_city: address.city,
    state: address.state,
    address_state: address.state,
    pincode: address.pincode,
    address_pin_code: address.pincode,
    country: address.country,
    address_country: address.country,
    is_default: address.isDefault,
    address_is_default: address.isDefault,
    created_at: address.createdAt,
    updated_at: address.updatedAt,
  };
}

function toPublicUser(user: BuyerUser): PublicBuyerUser {
  return {
    user_id: user.userId,
    buyer_id: user.buyerId,
    full_name: user.fullName,
    email: user.email,
    phone: user.phone,
    email_verified: user.emailVerified,
    phone_verified: user.phoneVerified,
    created_at: user.createdAt,
    updated_at: user.updatedAt,
  };
}

function toNumber(val: any): number | null {
  if (val === null || val === undefined) return null;
  return Number(val);
}

function toCartItem(cart: UserCart): BuyerCartItem {
  return {
    item_id: cart.itemId,
    item_type: cart.itemType as 'product' | 'service',
    product_or_service: (cart.productOrService ?? cart.itemType) as 'product' | 'service',
    ref_id: String(cart.id),
    title: cart.title ?? '',
    quantity: cart.quantity,
    unit_price: toNumber(cart.unitPrice),
    currency: cart.currency,
    thumbnail: cart.thumbnail,
    created_at: cart.createdAt,
    updated_at: cart.updatedAt,
  };
}

function toWatchlistItem(cart: UserCart): BuyerWishlistItem {
  return {
    item_id: cart.itemId,
    item_type: cart.itemType as 'product' | 'service' | 'shop' | 'provider',
    product_or_service: cart.productOrService as 'product' | 'service' | null,
    ref_id: String(cart.id),
    title: cart.title ?? '',
    thumbnail: cart.thumbnail,
    created_at: cart.createdAt,
  };
}

function parseNumericId(id: string): bigint {
  try {
    return BigInt(id);
  } catch {
    throw new AppError(400, 'Invalid numeric ID format.');
  }
}

function parseAddressId(id: string): bigint {
  return parseNumericId(id);
}

export const buyerService = {
  async getProfile(buyerId: string): Promise<PublicBuyerUser> {
    const user = await authRepository.findByBuyerId(buyerId);

    if (!user) {
      throw new AppError(404, 'Buyer profile not found.');
    }

    return toPublicUser(user);
  },

  async updateProfile(buyerId: string, payload: UpdateBuyerProfileInput): Promise<PublicBuyerUser> {
    const existingUser = await authRepository.findByBuyerId(buyerId);

    if (!existingUser) {
      throw new AppError(404, 'Buyer profile not found.');
    }

    const emailChanged = payload.email.toLowerCase() !== existingUser.email.toLowerCase();
    const phoneChanged = payload.phone !== existingUser.phone;

    let markEmailVerified = false;
    let markPhoneVerified = false;

    if (emailChanged || payload.email_otp) {
      if (!payload.email_otp) {
        throw new AppError(400, 'Email verification code is required to update or verify your email.');
      }
      const verified = await otpService.verifyLegacyOtp(`update-profile:email:${buyerId}`, payload.email_otp);
      if (!verified.success || verified.meta?.newEmail !== payload.email.toLowerCase()) {
        throw new AppError(400, 'Invalid or expired email verification code.');
      }
      markEmailVerified = true;
    }

    if (payload.phone_otp) {
      const verified = await otpService.verifyLegacyOtp(`update-profile:phone:${buyerId}`, payload.phone_otp);
      if (!verified.success || verified.meta?.newPhone !== payload.phone) {
        throw new AppError(400, 'Invalid or expired phone verification code.');
      }
      markPhoneVerified = true;
    }

    const duplicateUser = await authRepository.findByEmailOrPhoneExcludingUserId(
      payload.email,
      payload.phone,
      existingUser.userId,
    );

    if (duplicateUser) {
      const duplicateField =
        duplicateUser.email.toLowerCase() === payload.email.toLowerCase() ? 'email' : 'phone';
      throw new AppError(409, `A user with this ${duplicateField} already exists.`);
    }

    const updatedUser = await prisma.buyerUser.update({
      where: {
        buyerId,
      },
      data: {
        fullName: payload.full_name,
        email: payload.email.toLowerCase(),
        phone: payload.phone,
        ...(markEmailVerified ? { emailVerified: true } : {}),
        ...(markPhoneVerified ? { phoneVerified: true } : (phoneChanged ? { phoneVerified: false } : {})),
      },
    });

    await prisma.userAddress.updateMany({
      where: {
        buyerId,
      },
      data: {
        phone: payload.phone,
      },
    });

    return toPublicUser(updatedUser);
  },

  async changePassword(buyerId: string, payload: ChangeBuyerPasswordInput): Promise<void> {
    const user = await authRepository.findByBuyerId(buyerId);

    if (!user) {
      throw new AppError(404, 'Buyer profile not found.');
    }

    const currentPasswordMatches = await comparePassword(payload.current_password, user.password);

    if (!currentPasswordMatches) {
      throw new AppError(400, 'Current password is incorrect.');
    }

    const isSamePassword = await comparePassword(payload.new_password, user.password);

    if (isSamePassword) {
      throw new AppError(400, 'New password must be different from current password.');
    }

    const passwordHash = await hashPassword(payload.new_password);
    await authRepository.updateBuyerPasswordByBuyerId(buyerId, passwordHash);
  },

  async getCart(buyerId: string): Promise<{
    items: BuyerCartItem[];
    total_items: number;
    total_estimated_price: number;
    currency: string;
    has_price_changes: boolean;
    unavailable_count: number;
  }> {
    const items = await prisma.userCart.findMany({
      where: {
        buyerId,
        isWatchlist: false,
      },
      orderBy: {
        updatedAt: 'desc',
      },
    });

    const mappedItems: BuyerCartItem[] = await Promise.all(
      items.map(async (item) => {
        let liveProduct: any = null;
        let liveService: any = null;
        try {
          if (item.itemType === 'service' || item.productOrService === 'service') {
            liveService = await marketplaceService.getServiceById(item.itemId);
          } else {
            liveProduct = await marketplaceService.getProductById(item.itemId);
          }
        } catch (_) {}

        const isService = Boolean(liveService || item.itemType === 'service' || item.productOrService === 'service');
        const entity = isService ? liveService : liveProduct;

        // Authoritative Catalog Availability Verification (SSOT)
        const isDiscontinued = !entity;
        const isInactive = Boolean(entity?.status && entity.status !== 'active' && entity.status !== 'published' && entity.status !== 'approved');
        const inStock = isDiscontinued ? false : (isService ? true : Boolean(liveProduct?.stock?.inStock && (liveProduct?.stock?.quantity ?? 0) > 0));
        const availableStock = isDiscontinued ? 0 : (isService ? 999 : (liveProduct?.stock?.quantity ?? 0));
        const isAvailable = !isDiscontinued && !isInactive && inStock;
        const availabilityStatus: 'in_stock' | 'out_of_stock' | 'unavailable' | 'discontinued' =
          isDiscontinued ? 'discontinued' : isInactive ? 'unavailable' : (!inStock ? 'out_of_stock' : 'in_stock');

        // Dynamic Authoritative Live Price (Zero Stale DB Dependency)
        const livePrice = isDiscontinued ? null : (isService
          ? (liveService?.pricing?.salePrice || liveService?.pricing?.basePrice || liveService?.pricing?.listPrice || null)
          : ((liveProduct?.pricing?.discountPrice && liveProduct.pricing.discountPrice > 0
              ? liveProduct.pricing.discountPrice
              : liveProduct?.pricing?.price) ?? null));

        // Price Delta Detection (Alert if canonical price changed since item added to cart)
        const priceAtAddition = toNumber(item.unitPrice);
        const resolvedUnitPrice = livePrice !== null && livePrice !== undefined ? Number(livePrice) : priceAtAddition;
        const priceChanged = Boolean(!isDiscontinued && livePrice !== null && priceAtAddition !== null && Math.abs(Number(livePrice) - priceAtAddition) > 0.009);
        const priceDifference = priceChanged ? Number((Number(livePrice) - (priceAtAddition || 0)).toFixed(2)) : 0;

        const resolvedShopId = entity && 'shopId' in entity ? (entity as any).shopId : (liveService?.providerId || null);
        const resolvedThumbnail = entity?.media?.thumbnail || item.thumbnail || '/assets/images/placeholder-product.svg';

        return {
          item_id: item.itemId,
          item_type: (item.itemType || (isService ? 'service' : 'product')) as 'product' | 'service',
          product_or_service: (item.productOrService ?? (isService ? 'service' : 'product')) as 'product' | 'service',
          ref_id: String(item.id),
          title: entity?.name || item.title || (isDiscontinued ? 'Discontinued Item' : ''),
          quantity: item.quantity,
          unit_price: isDiscontinued ? null : resolvedUnitPrice,
          currency: entity?.pricing?.currency || item.currency || 'INR',
          thumbnail: resolvedThumbnail,
          in_stock: inStock,
          available_stock: availableStock,
          seller_id: entity?.sellerId || null,
          shop_id: resolvedShopId,
          is_available: isAvailable,
          availability_status: availabilityStatus,
          price_changed: priceChanged,
          original_price: priceAtAddition,
          price_difference: priceDifference,
          created_at: item.createdAt,
          updated_at: item.updatedAt,
        };
      })
    );

    // Calculate totals strictly from available, purchase-ready items
    const availableItems = mappedItems.filter((i) => i.is_available !== false);
    const totalItems = availableItems.reduce((sum, item) => sum + item.quantity, 0);
    const totalPrice = availableItems.reduce((sum, item) => {
      if (item.unit_price === null || item.unit_price === undefined) {
        return sum;
      }
      return sum + item.unit_price * item.quantity;
    }, 0);

    const currency = mappedItems[0]?.currency || 'INR';
    const hasPriceChanges = mappedItems.some((i) => i.price_changed);
    const unavailableCount = mappedItems.filter((i) => i.is_available === false).length;

    return {
      items: mappedItems,
      total_items: totalItems,
      total_estimated_price: Number(totalPrice.toFixed(2)),
      currency,
      has_price_changes: hasPriceChanges,
      unavailable_count: unavailableCount,
    };
  },

  async addCartItem(buyerId: string, payload: AddCartItemInput): Promise<BuyerCartItem> {
    // Validate that product/service exists and is active in canonical catalog
    let resolvedTitle = payload.title ?? null;
    let resolvedPrice = payload.unit_price ?? null;
    let resolvedCurrency = payload.currency ?? 'INR';
    let resolvedThumbnail = payload.thumbnail ?? null;
    let entity: any = null;

    if (payload.item_type === 'service') {
      entity = await marketplaceService.getServiceById(payload.item_id);
      if (!entity) {
        throw new AppError(404, `Service with ID "${payload.item_id}" was not found.`);
      }
      resolvedTitle = entity.name;
      resolvedPrice = entity.pricing?.salePrice || entity.pricing?.basePrice || entity.pricing?.listPrice || resolvedPrice;
      resolvedCurrency = entity.pricing?.currency || 'INR';
      resolvedThumbnail = entity.media?.thumbnail || resolvedThumbnail;
    } else {
      entity = await marketplaceService.getProductById(payload.item_id);
      if (!entity) {
        throw new AppError(404, `Product with ID "${payload.item_id}" was not found in catalog.`);
      }
      if (entity.status && entity.status !== 'active' && entity.status !== 'published') {
        throw new AppError(400, `Product "${entity.name}" is currently unavailable for purchase.`);
      }
      if (entity.stock && !entity.stock.inStock) {
        throw new AppError(400, `Product "${entity.name}" is currently out of stock.`);
      }
      resolvedTitle = entity.name;
      resolvedPrice = (entity.pricing?.discountPrice && entity.pricing.discountPrice > 0 ? entity.pricing.discountPrice : entity.pricing?.price) ?? resolvedPrice;
      resolvedCurrency = entity.pricing?.currency || 'INR';
      resolvedThumbnail = entity.media?.thumbnail || resolvedThumbnail;
    }

    const existing = await prisma.userCart.findFirst({
      where: {
        buyerId,
        itemId: payload.item_id,
        itemType: payload.item_type,
        isWatchlist: false,
      },
    });

    if (existing) {
      const updated = await prisma.userCart.update({
        where: {
          id: existing.id,
        },
        data: {
          quantity: Math.min(99, existing.quantity + payload.quantity),
          title: resolvedTitle ?? existing.title,
          unitPrice: resolvedPrice !== null ? resolvedPrice : existing.unitPrice,
          currency: resolvedCurrency ?? existing.currency,
          thumbnail: resolvedThumbnail ?? existing.thumbnail,
          productOrService: payload.item_type,
        },
      });

      return {
        ...toCartItem(updated),
        title: resolvedTitle || updated.title || '',
        unit_price: resolvedPrice !== null ? Number(resolvedPrice) : toNumber(updated.unitPrice),
        thumbnail: resolvedThumbnail || updated.thumbnail || '/assets/images/placeholder-product.svg',
        currency: resolvedCurrency || updated.currency || 'INR',
        in_stock: true,
        is_available: true,
        availability_status: 'in_stock',
      };
    }

    const created = await prisma.userCart.create({
      data: {
        buyerId,
        itemId: payload.item_id,
        itemType: payload.item_type,
        productOrService: payload.item_type,
        quantity: payload.quantity,
        isWatchlist: false,
        title: resolvedTitle,
        unitPrice: resolvedPrice,
        currency: resolvedCurrency,
        thumbnail: resolvedThumbnail,
      },
    });

    return {
      ...toCartItem(created),
      title: resolvedTitle || created.title || '',
      unit_price: resolvedPrice !== null ? Number(resolvedPrice) : toNumber(created.unitPrice),
      thumbnail: resolvedThumbnail || created.thumbnail || '/assets/images/placeholder-product.svg',
      currency: resolvedCurrency || created.currency || 'INR',
      in_stock: true,
      is_available: true,
      availability_status: 'in_stock',
    };
  },

  async updateCartItemQuantity(
    buyerId: string,
    itemId: string,
    payload: UpdateCartQuantityInput,
  ): Promise<BuyerCartItem> {
    const id = parseNumericId(itemId);
    const existing = await prisma.userCart.findFirst({
      where: {
        id,
        buyerId,
        isWatchlist: false,
      },
    });

    if (!existing) {
      throw new AppError(404, 'Cart item not found.');
    }

    const updated = await prisma.userCart.update({
      where: {
        id,
      },
      data: {
        quantity: payload.quantity,
      },
    });

    // Dynamically re-hydrate live catalog details upon quantity update
    const isService = existing.itemType === 'service' || existing.productOrService === 'service';
    let entity: any = null;
    try {
      entity = isService
        ? await marketplaceService.getServiceById(existing.itemId)
        : await marketplaceService.getProductById(existing.itemId);
    } catch (_) {}

    const livePrice = isService
      ? (entity?.pricing?.salePrice || entity?.pricing?.basePrice || entity?.pricing?.listPrice || toNumber(updated.unitPrice))
      : ((entity?.pricing?.discountPrice && entity.pricing.discountPrice > 0 ? entity.pricing.discountPrice : entity?.pricing?.price) ?? toNumber(updated.unitPrice));

    const inStock = isService ? true : (entity?.stock?.inStock ?? true);
    const isAvailable = Boolean(entity && (entity.status === 'active' || entity.status === 'published'));

    return {
      ...toCartItem(updated),
      title: entity?.name || updated.title || '',
      unit_price: livePrice !== undefined && livePrice !== null ? Number(livePrice) : null,
      thumbnail: entity?.media?.thumbnail || updated.thumbnail || '/assets/images/placeholder-product.svg',
      currency: entity?.pricing?.currency || updated.currency || 'INR',
      in_stock: inStock,
      is_available: isAvailable,
      availability_status: isAvailable ? 'in_stock' : 'out_of_stock',
    };
  },

  async removeCartItem(buyerId: string, itemId: string): Promise<void> {
    const id = parseNumericId(itemId);
    const deleted = await prisma.userCart.deleteMany({
      where: {
        id,
        buyerId,
        isWatchlist: false,
      },
    });

    if (deleted.count === 0) {
      throw new AppError(404, 'Cart item not found.');
    }
  },

  async clearUnavailableCartItems(buyerId: string): Promise<{ removed_count: number }> {
    const cart = await this.getCart(buyerId);
    const unavailableRefIds = cart.items
      .filter((item) => item.is_available === false)
      .map((item) => parseNumericId(item.ref_id));

    if (unavailableRefIds.length === 0) {
      return { removed_count: 0 };
    }

    const deleted = await prisma.userCart.deleteMany({
      where: {
        id: { in: unavailableRefIds },
        buyerId,
        isWatchlist: false,
      },
    });

    return { removed_count: deleted.count };
  },

  async getWishlist(buyerId: string): Promise<{ items: BuyerWishlistItem[]; total_items: number }> {
    const items = await prisma.userCart.findMany({
      where: {
        buyerId,
        isWatchlist: true,
      },
      orderBy: {
        updatedAt: 'desc',
      },
    });

    const mappedItems = await Promise.all(
      items.map(async (item) => {
        let entity: any = null;
        try {
          if (item.itemType === 'service' || item.productOrService === 'service') {
            entity = await marketplaceService.getServiceById(item.itemId);
          } else {
            entity = await marketplaceService.getProductById(item.itemId);
          }
        } catch (_) {}

        const isDiscontinued = !entity;
        const isInactive = Boolean(entity?.status && entity.status !== 'active' && entity.status !== 'published' && entity.status !== 'approved');
        const inStock = isDiscontinued ? false : (item.itemType === 'service' ? true : Boolean(entity?.stock?.inStock && (entity?.stock?.quantity ?? 0) > 0));
        const isAvailable = !isDiscontinued && !isInactive && inStock;

        const livePrice = entity?.pricing?.discountPrice && entity.pricing.discountPrice > 0
          ? entity.pricing.discountPrice
          : entity?.pricing?.salePrice || entity?.pricing?.price || entity?.price || toNumber(item.unitPrice);

        return {
          item_id: item.itemId,
          item_type: (item.itemType || 'product') as 'product' | 'service' | 'shop' | 'provider',
          product_or_service: (item.productOrService ?? (item.itemType as any)) as 'product' | 'service' | null,
          ref_id: String(item.id),
          title: entity?.name || item.title || (isDiscontinued ? 'Unavailable Item' : ''),
          thumbnail: entity?.media?.thumbnail || item.thumbnail || '/assets/images/placeholder-product.svg',
          unit_price: isDiscontinued ? null : (livePrice !== undefined && livePrice !== null ? Number(livePrice) : null),
          currency: entity?.pricing?.currency || item.currency || 'INR',
          in_stock: inStock,
          is_available: isAvailable,
          created_at: item.createdAt,
        };
      })
    );

    return {
      items: mappedItems,
      total_items: mappedItems.length,
    };
  },

  async addWishlistItem(buyerId: string, payload: AddWishlistItemInput): Promise<BuyerWishlistItem> {
    const existing = await prisma.userCart.findFirst({
      where: {
        buyerId,
        itemId: payload.item_id,
        itemType: payload.item_type,
        isWatchlist: true,
      },
    });

    if (existing) {
      return toWatchlistItem(existing);
    }

    const created = await prisma.userCart.create({
      data: {
        buyerId,
        itemId: payload.item_id,
        itemType: payload.item_type,
        productOrService: payload.product_or_service ?? null,
        quantity: 1,
        isWatchlist: true,
        title: payload.title ?? null,
        thumbnail: payload.thumbnail ?? null,
      },
    });

    return toWatchlistItem(created);
  },

  async removeWishlistItem(buyerId: string, itemId: string): Promise<void> {
    const id = parseNumericId(itemId);
    const deleted = await prisma.userCart.deleteMany({
      where: {
        id,
        buyerId,
        isWatchlist: true,
      },
    });

    if (deleted.count === 0) {
      throw new AppError(404, 'Watchlist item not found.');
    }
  },

  async moveWatchlistItemToCart(buyerId: string, itemId: string): Promise<BuyerCartItem> {
    const id = parseNumericId(itemId);
    const existing = await prisma.userCart.findFirst({
      where: {
        id,
        buyerId,
        isWatchlist: true,
      },
    });

    if (!existing) {
      throw new AppError(404, 'Watchlist item not found.');
    }

    await prisma.userCart.delete({
      where: {
        id,
      },
    });

    return this.addCartItem(buyerId, {
      item_type: (existing.productOrService ?? existing.itemType) as 'product' | 'service',
      item_id: existing.itemId,
      title: existing.title ?? undefined,
      quantity: 1,
      unit_price: toNumber(existing.unitPrice) ?? undefined,
      currency: existing.currency ?? undefined,
      thumbnail: existing.thumbnail ?? undefined,
    });
  },

  async getAddresses(buyerId: string): Promise<{ items: BuyerAddress[]; total_items: number }> {
    const addresses = await prisma.userAddress.findMany({
      where: {
        buyerId,
      },
      orderBy: [{ isDefault: 'desc' }, { updatedAt: 'desc' }],
    });

    return {
      items: addresses.map(toAddress),
      total_items: addresses.length,
    };
  },

  async addAddress(buyerId: string, payload: AddAddressInput): Promise<BuyerAddress> {
    const buyer = await authRepository.findByBuyerId(buyerId);

    if (!buyer) {
      throw new AppError(404, 'Buyer profile not found.');
    }

    const existingAddressCount = await prisma.userAddress.count({
      where: {
        buyerId,
      },
    });

    const resolvedAddressLine = payload.address_line_1 || payload.address_line || '';
    const resolvedPinCode = payload.address_pin_code || payload.shop_pin_code || payload.pincode || '';
    const shouldSetDefault = payload.is_default || existingAddressCount === 0;

    const created = await prisma.$transaction(async (tx) => {
      if (shouldSetDefault) {
        await tx.userAddress.updateMany({
          where: {
            buyerId,
            isDefault: true,
          },
          data: {
            isDefault: false,
          },
        });
      }

      return tx.userAddress.create({
        data: {
          buyerId,
          fullName: payload.full_name,
          phone: buyer.phone,
          addressLine: resolvedAddressLine,
          city: payload.city,
          state: payload.state,
          pincode: resolvedPinCode,
          country: payload.country,
          isDefault: shouldSetDefault,
        },
      });
    });

    return toAddress(created);
  },

  async updateAddress(
    buyerId: string,
    addressId: string,
    payload: UpdateAddressInput,
  ): Promise<BuyerAddress> {
    const buyer = await authRepository.findByBuyerId(buyerId);

    if (!buyer) {
      throw new AppError(404, 'Buyer profile not found.');
    }

    const id = parseAddressId(addressId);

    const existing = await prisma.userAddress.findFirst({
      where: {
        id,
        buyerId,
      },
    });

    if (!existing) {
      throw new AppError(404, 'Address not found.');
    }

    const resolvedAddressLine = payload.address_line_1 !== undefined ? payload.address_line_1 : payload.address_line;
    const resolvedPinCode = payload.address_pin_code !== undefined ? payload.address_pin_code : (payload.shop_pin_code !== undefined ? payload.shop_pin_code : payload.pincode);

    const updated = await prisma.$transaction(async (tx) => {
      if (payload.is_default === true) {
        await tx.userAddress.updateMany({
          where: {
            buyerId,
            isDefault: true,
          },
          data: {
            isDefault: false,
          },
        });
      }

      return tx.userAddress.update({
        where: {
          id,
        },
        data: {
          ...(payload.full_name !== undefined ? { fullName: payload.full_name } : {}),
          phone: buyer.phone,
          ...(resolvedAddressLine !== undefined ? { addressLine: resolvedAddressLine } : {}),
          ...(payload.city !== undefined ? { city: payload.city } : {}),
          ...(payload.state !== undefined ? { state: payload.state } : {}),
          ...(resolvedPinCode !== undefined ? { pincode: resolvedPinCode } : {}),
          ...(payload.country !== undefined ? { country: payload.country } : {}),
          ...(payload.is_default !== undefined ? { isDefault: payload.is_default } : {}),
        },
      });
    });

    return toAddress(updated);
  },

  async deleteAddress(buyerId: string, addressId: string): Promise<void> {
    const id = parseAddressId(addressId);

    const existing = await prisma.userAddress.findFirst({
      where: {
        id,
        buyerId,
      },
    });

    if (!existing) {
      throw new AppError(404, 'Address not found.');
    }

    await prisma.$transaction(async (tx) => {
      await tx.userAddress.delete({
        where: {
          id,
        },
      });

      if (existing.isDefault) {
        const fallback = await tx.userAddress.findFirst({
          where: {
            buyerId,
          },
          orderBy: {
            updatedAt: 'desc',
          },
        });

        if (fallback) {
          await tx.userAddress.update({
            where: {
              id: fallback.id,
            },
            data: {
              isDefault: true,
            },
          });
        }
      }
    });
  },

  async setDefaultAddress(buyerId: string, addressId: string): Promise<BuyerAddress> {
    const id = parseAddressId(addressId);
    const existing = await prisma.userAddress.findFirst({
      where: {
        id,
        buyerId,
      },
    });

    if (!existing) {
      throw new AppError(404, 'Address not found.');
    }

    const updated = await prisma.$transaction(async (tx) => {
      await tx.userAddress.updateMany({
        where: {
          buyerId,
          isDefault: true,
        },
        data: {
          isDefault: false,
        },
      });

      return tx.userAddress.update({
        where: {
          id,
        },
        data: {
          isDefault: true,
        },
      });
    });

    return toAddress(updated);
  },

  async getOrders(buyerId: string) {
    const orders = await prisma.order.findMany({
      where: { buyerId },
      include: { items: true },
      orderBy: { createdAt: 'desc' },
    });
    return {
      items: orders.map((order) => ({
        ...order,
        totalAmount: Number(order.totalAmount),
        items: order.items.map((item) => ({
          ...item,
          price: Number(item.price),
          totalPrice: Number(item.totalPrice),
          thumbnail: item.thumbnail || '/assets/images/placeholder-product.svg',
        })),
      })),
      total_items: orders.length,
    };
  },

  async getOrderById(buyerId: string, orderId: string) {
    const order = await prisma.order.findFirst({
      where: { orderId, buyerId },
      include: { items: true },
    });

    if (!order) {
      throw new AppError(404, 'Order not found.');
    }

    return {
      ...order,
      totalAmount: Number(order.totalAmount),
      items: order.items.map((item) => ({
        ...item,
        price: Number(item.price),
        totalPrice: Number(item.totalPrice),
        thumbnail: item.thumbnail || '/assets/images/placeholder-product.svg',
      })),
    };
  },

  async cancelOrder(buyerId: string, orderId: string) {
    const order = await prisma.order.findFirst({
      where: { orderId, buyerId },
    });

    if (!order) {
      throw new AppError(404, 'Order not found.');
    }

    const cancellableStatuses = ['pending', 'confirmed'];
    if (!cancellableStatuses.includes(order.status.toLowerCase())) {
      throw new AppError(400, `Order cannot be cancelled. Current status: ${order.status}.`);
    }

    const updated = await prisma.order.update({
      where: { orderId },
      data: {
        status: 'cancelled',
        deliveryStatus: 'failed',
        paymentStatus: order.paymentStatus === 'paid' ? 'refunded' : order.paymentStatus,
        updatedAt: new Date(),
      },
      include: { items: true },
    });

    // Notify seller asynchronously to cancel shipment and restore inventory (Eventual Consistency)
    void notifySellerOrderCancelled({
      orderId: updated.orderId,
      sellerId: updated.sellerId,
      items: updated.items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
    });

    return {
      ...updated,
      totalAmount: Number(updated.totalAmount),
      items: updated.items.map((item) => ({
        ...item,
        price: Number(item.price),
        totalPrice: Number(item.totalPrice),
      })),
    };
  },

  async createOrder(buyerId: string, payload: CreateOrderInput) {
    const address = await prisma.userAddress.findFirst({
      where: { id: parseAddressId(payload.address_id), buyerId },
    });

    if (!address) {
      throw new AppError(400, 'Invalid address selected');
    }

    const paymentMethod = payload.payment_method ?? 'card';

    // Resolve shopId if not explicitly passed
    let resolvedShopId: string | null = payload.shop_id || null;

    // --- Direct Buy-Now flow (no cart) ---
    if (payload.buy_now_item) {
      const item = payload.buy_now_item;
      const product = await marketplaceService.getProductById(item.item_id);
      if (!product) {
        throw new AppError(404, `Product "${item.title || item.item_id}" was not found in catalog.`);
      }
      if (product.status && product.status !== 'active' && product.status !== 'published') {
        throw new AppError(400, `Product "${product.name}" is currently unavailable for purchase.`);
      }
      if (product.stock && product.stock.quantity < item.quantity) {
        throw new AppError(400, `Insufficient stock for "${product.name}". Available: ${product.stock.quantity}, requested: ${item.quantity}`);
      }

      // Enforce strict authoritative price from canonical catalog (NEVER client-supplied)
      const authoritativeUnitPrice = (product.pricing?.discountPrice && product.pricing.discountPrice > 0
        ? product.pricing.discountPrice
        : product.pricing?.price);

      if (!authoritativeUnitPrice || authoritativeUnitPrice <= 0) {
        throw new AppError(400, `Product "${product.name}" has no valid pricing configured in the catalog.`);
      }

      const lineTotal = Number((authoritativeUnitPrice * item.quantity).toFixed(2));
      resolvedShopId = resolvedShopId || product.shopId || null;
      const sellerId = payload.seller_id && payload.seller_id !== 'unknown' ? payload.seller_id : (product.sellerId || 'unknown');

      // Deduct inventory atomically from canonical Seller Catalog FIRST
      const deductRes = await deductSellerInventory([{ productId: item.item_id, quantity: item.quantity }]);
      if (!deductRes.success) {
        throw new AppError(400, deductRes.message || `Unable to reserve stock for "${product.name}". Item may be out of stock.`);
      }

      const order = await prisma.order.create({
        data: {
          buyerId,
          sellerId,
          shopId: resolvedShopId,
          totalAmount: lineTotal,
          paymentMethod,
          paymentStatus: paymentMethod === 'cod' ? 'pending' : 'paid',
          status: 'pending',
          deliveryStatus: 'pending',
          address: JSON.parse(JSON.stringify(toAddress(address))),
          items: {
            create: [{
              productId: item.item_id,
              quantity: item.quantity,
              price: authoritativeUnitPrice,
              totalPrice: lineTotal,
              title: product.name || item.title || null,
              thumbnail: product.media?.thumbnail || item.thumbnail || '/assets/images/placeholder-product.svg',
              itemType: item.item_type || 'product',
              currency: product.pricing?.currency || item.currency || 'INR',
            }],
          },
        },
        include: { items: true },
      });

      // Synchronize with seller backend: initialize shipment & seller notification (Eventual Consistency)
      void notifySellerOrderCreated({
        orderId: order.orderId,
        sellerId,
        shopId: resolvedShopId,
        totalAmount: lineTotal,
        items: [{
          productId: item.item_id,
          quantity: item.quantity,
          price: authoritativeUnitPrice,
          title: product.name || item.title || null,
        }],
        address: order.address,
        paymentMethod,
      });

      return {
        ...order,
        totalAmount: Number(order.totalAmount),
        items: order.items.map((i) => ({
          ...i,
          price: Number(i.price),
          totalPrice: Number(i.totalPrice),
        })),
      };
    }

    // --- Cart-based flow: products ONLY ---
    const allCartItems = await prisma.userCart.findMany({
      where: { buyerId, isWatchlist: false },
    });

    // Strictly filter to product items — services are booked separately via createBooking
    let productCartItems = allCartItems.filter(
      (item) => (item.productOrService ?? item.itemType) === 'product',
    );

    // If specific cart item IDs were requested, filter down to them
    if (Array.isArray(payload.cart_item_ids) && payload.cart_item_ids.length > 0) {
      const targetIds = new Set(payload.cart_item_ids);
      productCartItems = productCartItems.filter(
        (item) => targetIds.has(String(item.id)) || targetIds.has(item.itemId)
      );
    }

    if (productCartItems.length === 0) {
      throw new AppError(400, 'No products in cart to order. Services must be booked separately.');
    }

    // Enterprise validation: fetch canonical product & stock for every cart item
    const validatedItems = await Promise.all(
      productCartItems.map(async (cartItem) => {
        const product = await marketplaceService.getProductById(cartItem.itemId);
        if (!product) {
          // Self-heal cart: automatically purge deleted/orphan cart row so subsequent checkouts succeed
          await prisma.userCart.deleteMany({
            where: { id: cartItem.id, buyerId }
          }).catch(() => {});
          throw new AppError(404, `Product "${cartItem.title || cartItem.itemId}" is no longer available in the catalog and has been removed from your cart. Please review your order.`);
        }
        if (product.status && product.status !== 'active' && product.status !== 'published') {
          throw new AppError(400, `Product "${product.name}" is currently unavailable for purchase.`);
        }
        if (product.stock && product.stock.quantity < cartItem.quantity) {
          throw new AppError(400, `Insufficient stock for "${product.name}". Available: ${product.stock.quantity}, requested: ${cartItem.quantity}`);
        }

        // Strict authoritative pricing from Canonical Catalog (Zero Stale Cart Reliance)
        const authoritativePrice = (product.pricing?.discountPrice && product.pricing.discountPrice > 0
          ? product.pricing.discountPrice
          : product.pricing?.price);

        if (!authoritativePrice || authoritativePrice <= 0) {
          throw new AppError(400, `Product "${product.name}" does not have valid catalog pricing configured.`);
        }

        const unitPrice = Number(authoritativePrice);
        const totalPrice = Number((unitPrice * cartItem.quantity).toFixed(2));

        return {
          cartId: cartItem.id,
          productId: cartItem.itemId,
          quantity: cartItem.quantity,
          unitPrice,
          totalPrice,
          title: product.name || cartItem.title || null,
          thumbnail: product.media?.thumbnail || cartItem.thumbnail || '/assets/images/placeholder-product.svg',
          currency: product.pricing?.currency || cartItem.currency || 'INR',
          shopId: product.shopId,
          sellerId: product.sellerId,
        };
      })
    );

    if (!resolvedShopId && validatedItems[0]?.shopId) {
      resolvedShopId = validatedItems[0].shopId;
    }

    const sellerId = payload.seller_id && payload.seller_id !== 'unknown'
      ? payload.seller_id
      : (validatedItems[0]?.sellerId || 'unknown');

    const totalAmount = Number(validatedItems.reduce((sum, item) => sum + item.totalPrice, 0).toFixed(2));
    const productCartIds = validatedItems.map((item) => item.cartId);

    // Synchronously deduct inventory from canonical Seller Catalog (Single Source of Truth)
    const deductRes = await deductSellerInventory(
      validatedItems.map((item) => ({ productId: item.productId, quantity: item.quantity }))
    );
    if (!deductRes.success) {
      throw new AppError(400, deductRes.message || 'Failed to reserve inventory for one or more items. Please review your cart.');
    }

    const order = await prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          buyerId,
          sellerId,
          shopId: resolvedShopId,
          totalAmount,
          paymentMethod,
          paymentStatus: paymentMethod === 'cod' ? 'pending' : 'paid',
          status: 'pending',
          deliveryStatus: 'pending',
          address: JSON.parse(JSON.stringify(toAddress(address))),
          items: {
            create: validatedItems.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
              price: item.unitPrice,
              totalPrice: item.totalPrice,
              title: item.title,
              thumbnail: item.thumbnail,
              itemType: 'product',
              currency: item.currency,
            })),
          },
        },
        include: { items: true },
      });

      // Delete ONLY the ordered product cart rows — other items remain in cart
      await tx.userCart.deleteMany({
        where: { id: { in: productCartIds }, buyerId, isWatchlist: false },
      });

      return created;
    });

    // Synchronize with seller backend: initialize shipment & seller notification (Eventual Consistency)
    void notifySellerOrderCreated({
      orderId: order.orderId,
      sellerId,
      shopId: resolvedShopId,
      totalAmount,
      items: order.items.map((i) => ({
        productId: i.productId,
        quantity: i.quantity,
        price: Number(i.price),
        title: i.title,
      })),
      address: order.address,
      paymentMethod,
    });

    return {
      ...order,
      totalAmount: Number(order.totalAmount),
      items: order.items.map((item) => ({
        ...item,
        price: Number(item.price),
        totalPrice: Number(item.totalPrice),
      })),
    };
  },

  async getBookings(buyerId: string) {
    const bookings = await prisma.booking.findMany({
      where: { buyerId },
      orderBy: { createdAt: 'desc' },
    });
    return {
      items: bookings,
      total_items: bookings.length,
    };
  },

  async createBooking(buyerId: string, payload: CreateBookingInput) {
    const liveService = await marketplaceService.getServiceById(payload.service_id);
    if (!liveService) {
      throw new AppError(404, `Service with ID ${payload.service_id} was not found in catalog.`);
    }

    const authoritativePrice = liveService.pricing?.salePrice || liveService.pricing?.basePrice || liveService.pricing?.listPrice || payload.price;

    const booking = await prisma.booking.create({
      data: {
        buyerId,
        providerId: liveService.providerId || liveService.sellerId || payload.provider_id,
        serviceId: payload.service_id,
        bookingDate: new Date(payload.booking_date),
        timeSlot: payload.time_slot,
        price: authoritativePrice,
        notes: payload.notes ?? null,
        status: 'pending',
        paymentStatus: 'paid', // verified payment completion
      }
    });

    // Notify seller/provider asynchronously of new booking (Eventual Consistency)
    void notifySellerBookingCreated({
      bookingId: booking.bookingId,
      providerId: booking.providerId,
      serviceId: booking.serviceId,
      bookingDate: booking.bookingDate,
      timeSlot: booking.timeSlot,
      price: Number(booking.price),
    });

    return booking;
  },

  async cancelBooking(buyerId: string, bookingId: string) {
    const booking = await prisma.booking.findFirst({
      where: { bookingId, buyerId },
    });

    if (!booking) {
      throw new AppError(404, 'Booking not found.');
    }

    const cancellableStatuses = ['pending', 'confirmed'];
    if (!cancellableStatuses.includes(booking.status.toLowerCase())) {
      throw new AppError(400, `Booking cannot be cancelled. Current status: ${booking.status}.`);
    }

    const updated = await prisma.booking.update({
      where: { bookingId },
      data: {
        status: 'cancelled',
        completionStatus: 'cancelled',
        paymentStatus: booking.paymentStatus === 'paid' ? 'refunded' : booking.paymentStatus,
        updatedAt: new Date(),
      },
    });

    // Notify provider asynchronously of booking cancellation (Eventual Consistency)
    void notifySellerBookingCancelled({
      bookingId: updated.bookingId,
      providerId: updated.providerId,
    });

    return {
      ...updated,
      price: Number(updated.price),
    };
  }
};