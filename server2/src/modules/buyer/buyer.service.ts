import type { BuyerUser, UserAddress, UserCart } from '@prisma/client';

import { prisma } from '../../config/db';
import { marketplaceService } from '../marketplace/marketplace.service';
import { AppError } from '../../utils/appError';
import { comparePassword, hashPassword } from '../../utils/hash';
import { authRepository } from '../auth/auth.repository';
import { otpService } from '../../services/email/otp.service';
import { urlsConfig } from '../../config/urls.config';
import { authConfig } from '../../config/auth.config';
import { logger } from '../../config/logger';

async function deductSellerInventory(items: Array<{ productId: string; quantity: number }>): Promise<void> {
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
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      logger.warn(`[Inventory Deduct] Warning: Failed to deduct inventory on seller backend (${response.status}): ${errText}`);
    } else {
      logger.info(`[Inventory Deduct] Successfully deducted inventory for ${items.length} items on canonical seller backend`);
    }
  } catch (error) {
    logger.warn(`[Inventory Deduct] Error calling seller inventory deduction: ${error instanceof Error ? error.message : error}`);
  }
}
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
  created_at: Date;
};

type BuyerAddress = {
  id: string;
  buyer_id: string;
  full_name: string;
  phone: string;
  address_line: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  is_default: boolean;
  created_at: Date;
  updated_at: Date;
};

function toAddress(address: UserAddress): BuyerAddress {
  return {
    id: String(address.id),
    buyer_id: address.buyerId,
    full_name: address.fullName,
    phone: address.phone,
    address_line: address.addressLine,
    city: address.city,
    state: address.state,
    pincode: address.pincode,
    country: address.country,
    is_default: address.isDefault,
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

    const mappedItems = await Promise.all(
      items.map(async (item) => {
        let liveProduct = null;
        try {
          liveProduct = await marketplaceService.getProductById(item.itemId);
        } catch (_) {}

        return {
          item_id: item.itemId,
          item_type: item.itemType as 'product' | 'service',
          product_or_service: (item.productOrService ?? item.itemType) as 'product' | 'service',
          ref_id: String(item.id),
          title: liveProduct?.name || item.title || '',
          quantity: item.quantity,
          unit_price:
            (liveProduct?.pricing?.discountPrice && liveProduct.pricing.discountPrice > 0
              ? liveProduct.pricing.discountPrice
              : liveProduct?.pricing?.price) ??
            toNumber(item.unitPrice),
          currency: liveProduct?.pricing?.currency || item.currency || 'INR',
          thumbnail: liveProduct?.media?.thumbnail || item.thumbnail || null,
          created_at: item.createdAt,
          updated_at: item.updatedAt,
        };
      })
    );
    const totalItems = mappedItems.reduce((sum, item) => sum + item.quantity, 0);
    const totalPrice = mappedItems.reduce((sum, item) => {
      if (item.unit_price === null || item.unit_price === undefined) {
        return sum;
      }

      return sum + item.unit_price * item.quantity;
    }, 0);

    return {
      items: mappedItems,
      total_items: totalItems,
      total_estimated_price: Number(totalPrice.toFixed(2)),
      currency: 'USD',
    };
  },

  async addCartItem(buyerId: string, payload: AddCartItemInput): Promise<BuyerCartItem> {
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
          title: payload.title ?? existing.title,
          unitPrice: payload.unit_price ?? existing.unitPrice,
          currency: payload.currency ?? existing.currency,
          thumbnail: payload.thumbnail ?? existing.thumbnail,
          productOrService: payload.item_type,
        },
      });

      return toCartItem(updated);
    }

    const created = await prisma.userCart.create({
      data: {
        buyerId,
        itemId: payload.item_id,
        itemType: payload.item_type,
        productOrService: payload.item_type,
        quantity: payload.quantity,
        isWatchlist: false,
        title: payload.title ?? null,
        unitPrice: payload.unit_price ?? null,
        currency: payload.currency ?? null,
        thumbnail: payload.thumbnail ?? null,
      },
    });

    return toCartItem(created);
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

    return toCartItem(updated);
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

    const mappedItems = items.map(toWatchlistItem);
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
          addressLine: payload.address_line,
          city: payload.city,
          state: payload.state,
          pincode: payload.pincode,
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
          ...(payload.address_line !== undefined ? { addressLine: payload.address_line } : {}),
          ...(payload.city !== undefined ? { city: payload.city } : {}),
          ...(payload.state !== undefined ? { state: payload.state } : {}),
          ...(payload.pincode !== undefined ? { pincode: payload.pincode } : {}),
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

    if (!payload.seller_id || payload.seller_id === 'unknown') {
      throw new AppError(400, 'Seller ID is required to place this order.');
    }

    // Resolve shopId if not explicitly passed
    let resolvedShopId: string | null = payload.shop_id || null;

    // --- Direct Buy-Now flow (no cart) ---
    if (payload.buy_now_item) {
      const item = payload.buy_now_item;
      const totalAmount = item.unit_price * item.quantity;

      if (!resolvedShopId) {
        try {
          const product = await marketplaceService.getProductById(item.item_id);
          if (product?.shopId) {
            resolvedShopId = product.shopId;
          }
        } catch {
          // ignore error
        }
      }

      const order = await prisma.order.create({
        data: {
          buyerId,
          sellerId: payload.seller_id,
          shopId: resolvedShopId,
          totalAmount,
          paymentMethod,
          paymentStatus: paymentMethod === 'cod' ? 'pending' : 'paid',
          status: 'pending',
          deliveryStatus: 'pending',
          address: JSON.parse(JSON.stringify(toAddress(address))),
          items: {
            create: [{
              productId: item.item_id,
              quantity: item.quantity,
              price: item.unit_price,
              totalPrice: totalAmount,
              title: item.title ?? null,
              thumbnail: item.thumbnail ?? null,
              itemType: item.item_type,
              currency: item.currency ?? null,
            }],
          },
        },
        include: { items: true },
      });

      // Deduct inventory atomically from canonical Seller Catalog (Single Source of Truth)
      void deductSellerInventory([{ productId: item.item_id, quantity: item.quantity }]);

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

    if (!resolvedShopId) {
      try {
        const sampleItemId = productCartItems[0]?.itemId;
        if (sampleItemId) {
          const product = await marketplaceService.getProductById(sampleItemId);
          if (product?.shopId) {
            resolvedShopId = product.shopId;
          }
        }
      } catch {
        // ignore error
      }
    }

    const totalAmount = productCartItems.reduce((sum, item) => {
      const price = toNumber(item.unitPrice) || 0;
      return sum + price * item.quantity;
    }, 0);

    // Collect IDs of product cart rows to delete after order creation
    const productCartIds = productCartItems.map((item) => item.id);

    const order = await prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          buyerId,
          sellerId: payload.seller_id,
          shopId: resolvedShopId,
          totalAmount,
          paymentMethod,
          paymentStatus: paymentMethod === 'cod' ? 'pending' : 'paid',
          status: 'pending',
          deliveryStatus: 'pending',
          address: JSON.parse(JSON.stringify(toAddress(address))),
          items: {
            create: productCartItems.map((item) => ({
              productId: item.itemId,
              quantity: item.quantity,
              price: toNumber(item.unitPrice) || 0,
              totalPrice: (toNumber(item.unitPrice) || 0) * item.quantity,
              title: item.title ?? null,
              thumbnail: item.thumbnail ?? null,
              itemType: 'product', // always product here
              currency: item.currency ?? null,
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

    // Deduct inventory atomically from canonical Seller Catalog (Single Source of Truth)
    void deductSellerInventory(
      productCartItems.map((item) => ({ productId: item.itemId, quantity: item.quantity }))
    );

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
    const booking = await prisma.booking.create({
      data: {
        buyerId,
        providerId: payload.provider_id,
        serviceId: payload.service_id,
        bookingDate: new Date(payload.booking_date),
        timeSlot: payload.time_slot,
        price: payload.price,
        notes: payload.notes ?? null,
        status: 'pending',
        paymentStatus: 'paid', // fake payment completion
      }
    });

    return booking;
  }
};