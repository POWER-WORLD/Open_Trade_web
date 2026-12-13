import type { BuyerUser, BuyerAddress as PrismaBuyerAddress, BuyerCart as PrismaBuyerCart } from '@prisma/client';
import mongoose from 'mongoose';

import { prisma } from '../../config/db';
import { marketplaceService } from '../marketplace/marketplace.service';
import { AppError } from '../../utils/appError';
import { comparePassword, hashPassword } from '../../utils/hash';
import { authRepository } from '../auth/auth.repository';
import { toPublicUser } from '../auth/auth.service';
import { otpService } from '../../services/email/otp.service';
import { urlsConfig } from '../../config/urls.config';
import { authConfig } from '../../config/auth.config';
import { logger } from '../../config/logger';
import {
  BuyerProfileModel,
  BuyerSessionModel,
  BuyerActivityLogModel,
  BuyerSecurityLogModel,
  WishlistProductModel,
  WishlistServiceModel,
  OtpVerificationModel,
} from '../../models';
import {
  CustomerInquiryModel,
  BuyerMessageModel,
  ConversationModel,
  NotificationModel,
} from '../messages/messages.model';
import { generateOrderNumber, getPublicOrderNumber, generateEventId } from '../orders/orderUtils';
import { validateStatusTransition } from '../orders/orderStateMachine';
import { deductSellerInventory } from '../orders/inventoryDeductor';
import type {
  AddAddressInput,
  AddCartItemInput,
  AddWishlistItemInput,
  ChangeBuyerPasswordInput,
  CreateBookingInput,
  CreateOrderInput,
  DeleteBuyerAccountInput,
  UpdateAddressInput,
  UpdateBuyerPreferencesInput,
  UpdateBuyerProfileInput,
  UpdateCartQuantityInput,
} from './buyer.schema';

// Inventory deduction logic extracted to ../orders/inventoryDeductor.ts (batched + rollback + fail-closed)

async function notifySellerOrderCreated(orderData: {
  order_id: string;
  seller_id: string;
  shop_id?: string | null;
  order_total_amount: number;
  items: Array<{ product_id: string; order_item_quantity: number; order_item_price?: number; order_item_name?: string | null }>;
  order_shipping_address?: any;
  order_payment_method?: string;
}): Promise<void> {
  const seller_id = String(orderData.seller_id || '').trim();
  const db = mongoose.connection.db;

  if (db && seller_id) {
    try {
      await Promise.allSettled([
        db.collection('seller_notifications').insertOne({
          notification_id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          notification_recipient_id: seller_id,
          seller_id: seller_id,
          notification_type: 'order',
          notification_title: 'New Order Received',
          notification_content: `You received new order #${orderData.order_id} of ₹${orderData.order_total_amount}`,
          notification_is_read: false,
          notification_metadata: {
            order_id: orderData.order_id,
            order_total_amount: orderData.order_total_amount,
            items_count: orderData.items?.length || 0,
          },
          notification_created_at: new Date(),
        }),
        db.collection('shipments').insertOne({
          shipment_id: `ship_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          seller_id: seller_id,
          order_id: orderData.order_id,
          carrier_id: '',
          carrier_name: '',
          tracking_number: '',
          status: 'pending',
          shipping_address: orderData.order_shipping_address || {},
          tracking_history: [
            {
              status: 'order_placed',
              description: 'Order placed by customer',
              timestamp: new Date(),
            },
          ],
          created_at: new Date(),
          updated_at: new Date(),
        }),
      ]);

      logger.info(`[Order Sync] Directly synced order #${orderData.order_id} into shared MongoDB`);
      return;
    } catch (dbError: any) {
      logger.warn(`[Order Sync] Direct DB write warning: ${dbError.message}`);
    }
  }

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
      body: JSON.stringify({
        order_id: orderData.order_id,
        seller_id: orderData.seller_id,
        shop_id: orderData.shop_id,
        order_total_amount: orderData.order_total_amount,
        items: orderData.items.map((i) => ({
          product_id: i.product_id,
          order_item_quantity: i.order_item_quantity,
          order_item_price: i.order_item_price,
          order_item_name: i.order_item_name,
        })),
        order_items: orderData.items.map((i) => ({
          product_id: i.product_id,
          order_item_quantity: i.order_item_quantity,
          order_item_price: i.order_item_price,
          order_item_name: i.order_item_name,
        })),
        order_shipping_address: orderData.order_shipping_address,
        order_payment_method: orderData.order_payment_method,
      }),
      signal: AbortSignal.timeout(2000),
    });
  } catch {
    // Non-blocking: order creation succeeds even if seller notification fails
  }
}

async function notifySellerOrderCancelled(orderData: {
  order_id: string;
  seller_id?: string | null;
  items: Array<{ product_id: string; order_item_quantity: number }>;
}): Promise<void> {
  const db = mongoose.connection.db;
  if (db) {
    try {
      for (const item of orderData.items || []) {
        const product_id = String(item.product_id || '').trim();
        const qty = Number(item.order_item_quantity) || 1;
        if (product_id) {
          await db.collection('price_inventory_management').updateOne(
            { product_id },
            {
              $inc: {
                'inventory.inventory_available_quantity': qty,
              },
              $set: { inventory_status: 'in_stock', inventory_updated_at: new Date() },
            }
          );
        }
      }

      if (orderData.seller_id) {
        await db.collection('seller_notifications').insertOne({
          notification_id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          notification_recipient_id: orderData.seller_id,
          seller_id: orderData.seller_id,
          notification_type: 'order_cancelled',
          notification_title: 'Order Cancelled',
          notification_content: `Order #${orderData.order_id} was cancelled. Stock has been restored.`,
          notification_is_read: false,
          notification_metadata: { order_id: orderData.order_id },
          notification_created_at: new Date(),
        });
      }
      logger.info(`[Order Sync] Directly processed order #${orderData.order_id} cancellation in shared MongoDB`);
      return;
    } catch (err: any) {
      logger.warn(`[Order Sync] Direct cancellation DB warning: ${err.message}`);
    }
  }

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
      body: JSON.stringify({
        order_id: orderData.order_id,
        seller_id: orderData.seller_id,
        items: orderData.items.map((i) => ({
          product_id: i.product_id,
          order_item_quantity: i.order_item_quantity,
        })),
      }),
      signal: AbortSignal.timeout(2000),
    });
  } catch {
    // Non-blocking: order creation succeeds even if seller notification fails
  }
}

async function notifySellerBookingCreated(bookingData: {
  booking_id: string;
  provider_id: string;
  service_id: string;
  booking_date?: Date | string;
  time_slot?: string;
  price?: number;
}): Promise<void> {
  const db = mongoose.connection.db;
  if (db && bookingData.provider_id) {
    try {
      await db.collection('seller_notifications').insertOne({
        notification_id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        notification_recipient_id: bookingData.provider_id,
        seller_id: bookingData.provider_id,
        notification_type: 'booking',
        notification_title: 'New Service Booking',
        notification_content: `You received new booking #${bookingData.booking_id} for ₹${bookingData.price || 0}`,
        notification_is_read: false,
        notification_metadata: bookingData,
        notification_created_at: new Date(),
      });
      logger.info(`[Booking Sync] Directly saved booking #${bookingData.booking_id} notification to shared MongoDB`);
      return;
    } catch (err: any) {
      logger.warn(`[Booking Sync] Direct notification DB error: ${err.message}`);
    }
  }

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
      body: JSON.stringify({
        booking_id: bookingData.booking_id,
        provider_id: bookingData.provider_id,
        service_id: bookingData.service_id,
        booking_date: bookingData.booking_date,
        time_slot: bookingData.time_slot,
        price: bookingData.price,
      }),
      signal: AbortSignal.timeout(2000),
    });
  } catch {
    // Non-blocking: order creation succeeds even if seller notification fails
  }
}

async function notifySellerBookingCancelled(bookingData: {
  booking_id: string;
  provider_id?: string | null;
}): Promise<void> {
  const db = mongoose.connection.db;
  if (db && bookingData.provider_id) {
    try {
      await db.collection('seller_notifications').insertOne({
        notification_id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        notification_recipient_id: bookingData.provider_id,
        seller_id: bookingData.provider_id,
        notification_type: 'booking_cancelled',
        notification_title: 'Booking Cancelled',
        notification_content: `Booking #${bookingData.booking_id} was cancelled.`,
        notification_is_read: false,
        notification_metadata: bookingData,
        notification_created_at: new Date(),
      });
      logger.info(`[Booking Cancel] Directly saved cancellation notification to shared MongoDB`);
      return;
    } catch (err: any) {
      logger.warn(`[Booking Cancel] Direct DB error: ${err.message}`);
    }
  }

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
      body: JSON.stringify({
        booking_id: bookingData.booking_id,
        provider_id: bookingData.provider_id,
      }),
      signal: AbortSignal.timeout(2000),
    });
  } catch {
    // Non-blocking: order creation succeeds even if seller notification fails
  }
}

export type PublicBuyerUser = {
  buyer_id: string;
  user_id: string;
  buyer_full_name: string;
  buyer_email: string;
  buyer_phone_number: string;
  buyer_profile_image?: string | null;
  buyer_email_verified: boolean;
  buyer_phone_verified: boolean;
  buyer_account_status: string;
  buyer_created_at: Date;
  buyer_updated_at: Date;
  buyer_loyalty_tier?: string;
  buyer_loyalty_points?: number;
  preferences?: {
    theme?: string;
    language?: string;
    notifications?: {
      email?: boolean;
      push?: boolean;
      sms?: boolean;
    };
  };
  activity_summary?: {
    cart_items: number;
    wishlist_items: number;
    total_orders: number;
    total_bookings: number;
    total_addresses: number;
  };
};

export type BuyerCartItem = {
  item_id: string;
  item_type: 'product' | 'service';
  product_or_service: 'product' | 'service';
  ref_id: string;
  order_item_name: string;
  order_item_quantity: number;
  order_item_price: number | null;
  order_item_currency: string | null;
  order_item_thumbnail: string | null;
  in_stock?: boolean;
  inventory_available_quantity?: number;
  seller_id?: string | null;
  shop_id?: string | null;
  is_available?: boolean;
  availability_status?: 'in_stock' | 'out_of_stock' | 'unavailable' | 'discontinued';
  price_changed?: boolean;
  original_price?: number | null;
  price_difference?: number;
  cart_created_at: Date;
  cart_updated_at: Date;
};

export type BuyerWishlistItem = {
  item_id: string;
  item_type: 'product' | 'service' | 'shop' | 'provider';
  product_or_service: 'product' | 'service' | null;
  ref_id: string;
  order_item_name: string;
  order_item_thumbnail: string | null;
  order_item_price?: number | null;
  order_item_currency?: string | null;
  in_stock?: boolean;
  is_available?: boolean;
  cart_created_at: Date;
};

export type BuyerAddress = {
  address_id: string;
  buyer_id: string;
  address_recipient_name: string;
  address_phone_number: string;
  address_line_1: string;
  address_line_2?: string | null;
  address_city: string;
  address_state: string;
  address_pin_code: string;
  address_country: string;
  address_is_default: boolean;
  address_created_at: Date;
  address_updated_at: Date;
};

function toAddress(address: PrismaBuyerAddress): BuyerAddress {
  return {
    address_id: String(address.address_id),
    buyer_id: address.buyer_id,
    address_recipient_name: address.address_recipient_name,
    address_phone_number: address.address_phone_number,
    address_line_1: address.address_line_1,
    address_line_2: address.address_line_2,
    address_city: address.address_city,
    address_state: address.address_state,
    address_pin_code: address.address_pin_code,
    address_country: address.address_country,
    address_is_default: address.address_is_default,
    address_created_at: address.address_created_at,
    address_updated_at: address.address_updated_at,
  };
}

function toNumber(val: any): number | null {
  if (val === null || val === undefined) return null;
  return Number(val);
}

function toCartItem(cart: PrismaBuyerCart): BuyerCartItem {
  return {
    item_id: cart.item_id,
    item_type: cart.item_type as 'product' | 'service',
    product_or_service: (cart.product_or_service ?? cart.item_type) as 'product' | 'service',
    ref_id: String(cart.id),
    order_item_name: cart.order_item_name ?? '',
    order_item_quantity: cart.order_item_quantity,
    order_item_price: toNumber(cart.order_item_price),
    order_item_currency: cart.order_item_currency,
    order_item_thumbnail: cart.order_item_thumbnail,
    cart_created_at: cart.cart_created_at,
    cart_updated_at: cart.cart_updated_at,
  };
}

function toWatchlistItem(cart: PrismaBuyerCart): BuyerWishlistItem {
  return {
    item_id: cart.item_id,
    item_type: cart.item_type as 'product' | 'service' | 'shop' | 'provider',
    product_or_service: cart.product_or_service as 'product' | 'service' | null,
    ref_id: String(cart.id),
    order_item_name: cart.order_item_name ?? '',
    order_item_thumbnail: cart.order_item_thumbnail,
    cart_created_at: cart.cart_created_at,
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

async function ensureActiveBuyer(buyer_id: string): Promise<BuyerUser> {
  const buyer = await prisma.buyerUser.findUnique({ where: { buyer_id } });
  if (!buyer) throw new AppError(404, 'Buyer profile not found.');
  const buyerStatus = String(buyer.buyer_account_status || 'active').toLowerCase();
  if (['inactive', 'deactivated', 'suspended', 'banned', 'blocked'].includes(buyerStatus)) {
    throw new AppError(403, `Your buyer account is currently ${buyer.buyer_account_status}. Operational buyer actions are restricted.`);
  }
  return buyer;
}

function extractOrderOtpMetaFromEvents(events: any[] = []): {
  delivery_otp: string | null;
  delivery_otp_expires_at: string | null;
  delivery_agent_name: string | null;
} {
  for (let idx = events.length - 1; idx >= 0; idx -= 1) {
    const evt = events[idx];
    const meta = evt?.metadata && typeof evt.metadata === 'object' ? (evt.metadata as Record<string, unknown>) : null;
    if (meta?.delivery_otp) {
      return {
        delivery_otp: String(meta.delivery_otp),
        delivery_otp_expires_at: meta.expires_at ? String(meta.expires_at) : null,
        delivery_agent_name: meta.agent_name ? String(meta.agent_name) : null,
      };
    }
    const match = typeof evt?.message === 'string' ? evt.message.match(/Delivery OTP:\s*(\d{4,6})/i) : null;
    if (match?.[1]) {
      return {
        delivery_otp: match[1],
        delivery_otp_expires_at: null,
        delivery_agent_name: null,
      };
    }
  }
  return { delivery_otp: null, delivery_otp_expires_at: null, delivery_agent_name: null };
}

async function fetchActiveOtpMapByEntity(
  buyer_id: string,
  notificationType: 'delivery_otp' | 'service_otp',
): Promise<Map<string, { otp_code: string; expires_at: string | null; agent_name: string | null; agent_phone: string | null }>> {
  const otpMap = new Map<string, { otp_code: string; expires_at: string | null; agent_name: string | null; agent_phone: string | null }>();
  if (mongoose.connection.readyState !== mongoose.ConnectionStates.connected) {
    return otpMap;
  }

  try {
    const normBuyerId = String(buyer_id || '').trim();
    const recipients = Array.from(new Set([normBuyerId.toUpperCase(), normBuyerId.toLowerCase(), normBuyerId].filter(Boolean)));
    const docs = await NotificationModel.find({
      notification_recipient_id: { $in: recipients },
      notification_type: notificationType,
      'notification_metadata.superseded': { $ne: true },
      'notification_metadata.completed': { $ne: true },
    })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    for (const doc of docs) {
      const meta = (doc.notification_metadata && typeof doc.notification_metadata === 'object'
        ? doc.notification_metadata
        : {}) as Record<string, unknown>;
      const otpCode = meta.otp_code ? String(meta.otp_code).trim() : '';
      if (!otpCode) continue;

      const keys = [
        doc.entity_id,
        meta.order_id,
        meta.order_number,
        meta.booking_id,
      ]
        .map((k) => (k ? String(k).trim() : ''))
        .filter(Boolean);

      const entry = {
        otp_code: otpCode,
        expires_at: meta.expires_at ? String(meta.expires_at) : null,
        agent_name: meta.agent_name ? String(meta.agent_name) : null,
        agent_phone: meta.agent_phone ? String(meta.agent_phone) : null,
      };

      for (const k of keys) {
        if (!otpMap.has(k)) {
          otpMap.set(k, entry);
        }
      }
    }
  } catch {
    // Non-fatal fallback
  }

  return otpMap;
}

export const buyerService = {
  async getProfile(buyer_id: string): Promise<PublicBuyerUser> {
    const mongoConnected = mongoose.connection.readyState === mongoose.ConnectionStates.connected;

    const [user, existingMongoProfile, cartCount, wishlistCount, ordersCount, bookingsCount, addressesCount] =
      await Promise.all([
        authRepository.findByBuyerId(buyer_id),
        mongoConnected
          ? BuyerProfileModel.findOne({ buyer_id })
              .lean()
              .catch((err: any) => {
                logger.warn(`[getProfile] MongoDB fetch warning: ${err?.message}`);
                return null;
              })
          : Promise.resolve(null),
        prisma.buyerCart.count({ where: { buyer_id, is_watchlist: false } }).catch(() => 0),
        prisma.buyerCart.count({ where: { buyer_id, is_watchlist: true } }).catch(() => 0),
        prisma.order.count({ where: { buyer_id } }).catch(() => 0),
        prisma.booking.count({ where: { buyer_id } }).catch(() => 0),
        prisma.buyerAddress.count({ where: { buyer_id } }).catch(() => 0),
      ]);

    if (!user) {
      throw new AppError(404, 'Buyer profile not found.');
    }

    let mongoProfile: any = existingMongoProfile;
    if (!mongoProfile && mongoConnected) {
      try {
        mongoProfile = await BuyerProfileModel.create({
          buyer_id,
          buyer_profile_image: user.buyer_profile_image ?? null,
          buyer_loyalty_tier: 'bronze',
          buyer_loyalty_points: 0,
          preferences: {
            theme: 'light',
            language: 'en',
            notifications: { email: true, push: true, sms: false },
          },
        });
      } catch (err: any) {
        logger.warn(`[getProfile] MongoDB create warning: ${err?.message}`);
      }
    }

    return {
      ...toPublicUser(user),
      buyer_loyalty_tier: mongoProfile?.buyer_loyalty_tier ?? 'bronze',
      buyer_loyalty_points: mongoProfile?.buyer_loyalty_points ?? 0,
      preferences: {
        theme: mongoProfile?.preferences?.theme ?? 'light',
        language: mongoProfile?.preferences?.language ?? 'en',
        notifications: {
          email: mongoProfile?.preferences?.notifications?.email ?? true,
          push: mongoProfile?.preferences?.notifications?.push ?? true,
          sms: mongoProfile?.preferences?.notifications?.sms ?? false,
        },
      },
      activity_summary: {
        cart_items: cartCount,
        wishlist_items: wishlistCount,
        total_orders: ordersCount,
        total_bookings: bookingsCount,
        total_addresses: addressesCount,
      },
    };
  },

  async updateProfile(buyer_id: string, payload: UpdateBuyerProfileInput): Promise<PublicBuyerUser> {
    const existingUser = await authRepository.findByBuyerId(buyer_id);

    if (!existingUser) {
      throw new AppError(404, 'Buyer profile not found.');
    }

    const nextEmail = payload.buyer_email ? payload.buyer_email.toLowerCase() : existingUser.buyer_email.toLowerCase();
    const nextPhone = payload.buyer_phone_number ? payload.buyer_phone_number.trim() : existingUser.buyer_phone_number;
    const emailChanged = nextEmail !== existingUser.buyer_email.toLowerCase();
    const phoneChanged = nextPhone !== existingUser.buyer_phone_number;

    let markEmailVerified = false;
    let markPhoneVerified = false;

    if (emailChanged || payload.buyer_email_otp) {
      if (!payload.buyer_email_otp) {
        throw new AppError(400, 'Email verification code is required to update or verify your email.');
      }
      const verified = await otpService.verifyLegacyOtp(`update-profile:email:${buyer_id}`, payload.buyer_email_otp);
      if (!verified.success || (verified.meta?.newEmail && verified.meta.newEmail !== nextEmail)) {
        throw new AppError(400, 'Invalid or expired email verification code.');
      }
      markEmailVerified = true;
    }

    if (payload.buyer_phone_otp) {
      const verified = await otpService.verifyLegacyOtp(`update-profile:phone:${buyer_id}`, payload.buyer_phone_otp);
      if (!verified.success || (verified.meta?.newPhone && verified.meta.newPhone !== nextPhone)) {
        throw new AppError(400, 'Invalid or expired phone verification code.');
      }
      markPhoneVerified = true;
    }

    if (emailChanged || phoneChanged) {
      const duplicateUser = await authRepository.findByEmailOrPhoneExcludingBuyerId(
        nextEmail,
        nextPhone,
        existingUser.buyer_id,
      );

      if (duplicateUser) {
        const duplicateField =
          duplicateUser.buyer_email.toLowerCase() === nextEmail ? 'email' : 'phone';
        throw new AppError(409, `A user with this ${duplicateField} already exists.`);
      }
    }

    const updateData: any = {};
    if (payload.buyer_full_name !== undefined) {
      updateData.buyer_full_name = payload.buyer_full_name;
    }
    if (payload.buyer_email !== undefined) {
      updateData.buyer_email = nextEmail;
    }
    if (payload.buyer_phone_number !== undefined) {
      updateData.buyer_phone_number = nextPhone;
    }
    if (payload.buyer_profile_image !== undefined) {
      updateData.buyer_profile_image = payload.buyer_profile_image || null;
    }
    if (markEmailVerified) {
      updateData.buyer_email_verified = true;
    }
    if (markPhoneVerified) {
      updateData.buyer_phone_verified = true;
    } else if (phoneChanged) {
      updateData.buyer_phone_verified = false;
    }

    const updatedUser = await prisma.buyerUser.update({
      where: { buyer_id },
      data: updateData,
    });

    if (phoneChanged) {
      await prisma.buyerAddress.updateMany({
        where: { buyer_id },
        data: { address_phone_number: nextPhone },
      });
    }

    let mongoProfile: any = null;
    try {
      if (mongoose.connection.readyState === mongoose.ConnectionStates.connected) {
        const mongoUpdate: any = {};
        if (payload.buyer_profile_image !== undefined) {
          mongoUpdate.buyer_profile_image = payload.buyer_profile_image || null;
        }
        if (payload.preferences) {
          if (payload.preferences.theme) mongoUpdate['preferences.theme'] = payload.preferences.theme;
          if (payload.preferences.language) mongoUpdate['preferences.language'] = payload.preferences.language;
          if (payload.preferences.notifications) {
            if (payload.preferences.notifications.email !== undefined) {
              mongoUpdate['preferences.notifications.email'] = payload.preferences.notifications.email;
            }
            if (payload.preferences.notifications.push !== undefined) {
              mongoUpdate['preferences.notifications.push'] = payload.preferences.notifications.push;
            }
            if (payload.preferences.notifications.sms !== undefined) {
              mongoUpdate['preferences.notifications.sms'] = payload.preferences.notifications.sms;
            }
          }
        }

        if (Object.keys(mongoUpdate).length > 0) {
          mongoProfile = await BuyerProfileModel.findOneAndUpdate(
            { buyer_id },
            { $set: mongoUpdate },
            { new: true, upsert: true },
          ).lean();
        } else {
          mongoProfile = await BuyerProfileModel.findOne({ buyer_id }).lean();
        }

        await BuyerActivityLogModel.create({
          log_id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          buyer_id,
          action: 'profile_update',
          entity_type: 'buyer_profile',
          entity_id: buyer_id,
          description: 'Buyer profile updated successfully.',
        }).catch(() => {});
      }
    } catch (err: any) {
      logger.warn(`[updateProfile] MongoDB sync warning: ${err?.message}`);
    }

    return {
      ...toPublicUser(updatedUser),
      buyer_loyalty_tier: mongoProfile?.buyer_loyalty_tier ?? 'bronze',
      buyer_loyalty_points: mongoProfile?.buyer_loyalty_points ?? 0,
      preferences: {
        theme: mongoProfile?.preferences?.theme ?? 'light',
        language: mongoProfile?.preferences?.language ?? 'en',
        notifications: {
          email: mongoProfile?.preferences?.notifications?.email ?? true,
          push: mongoProfile?.preferences?.notifications?.push ?? true,
          sms: mongoProfile?.preferences?.notifications?.sms ?? false,
        },
      },
    };
  },

  async updatePreferences(buyer_id: string, payload: UpdateBuyerPreferencesInput) {
    const user = await authRepository.findByBuyerId(buyer_id);
    if (!user) {
      throw new AppError(404, 'Buyer profile not found.');
    }

    let mongoProfile: any = null;
    if (mongoose.connection.readyState === mongoose.ConnectionStates.connected) {
      const mongoUpdate: any = {};
      if (payload.theme) mongoUpdate['preferences.theme'] = payload.theme;
      if (payload.language) mongoUpdate['preferences.language'] = payload.language;
      if (payload.notifications) {
        if (payload.notifications.email !== undefined) {
          mongoUpdate['preferences.notifications.email'] = payload.notifications.email;
        }
        if (payload.notifications.push !== undefined) {
          mongoUpdate['preferences.notifications.push'] = payload.notifications.push;
        }
        if (payload.notifications.sms !== undefined) {
          mongoUpdate['preferences.notifications.sms'] = payload.notifications.sms;
        }
      }

      mongoProfile = await BuyerProfileModel.findOneAndUpdate(
        { buyer_id },
        { $set: mongoUpdate },
        { new: true, upsert: true },
      ).lean();
    }

    return {
      theme: mongoProfile?.preferences?.theme ?? payload.theme ?? 'light',
      language: mongoProfile?.preferences?.language ?? payload.language ?? 'en',
      notifications: {
        email: mongoProfile?.preferences?.notifications?.email ?? payload.notifications?.email ?? true,
        push: mongoProfile?.preferences?.notifications?.push ?? payload.notifications?.push ?? true,
        sms: mongoProfile?.preferences?.notifications?.sms ?? payload.notifications?.sms ?? false,
      },
    };
  },

  async deleteAccount(buyer_id: string, payload: DeleteBuyerAccountInput) {
    const user = await authRepository.findByBuyerId(buyer_id);
    if (!user) {
      throw new AppError(404, 'Buyer account not found.');
    }

    const passwordMatches = await comparePassword(payload.current_password, user.buyer_password_hash);
    if (!passwordMatches) {
      throw new AppError(400, 'Incorrect password. Account deletion aborted.');
    }

    if (payload.confirmation_phrase && payload.confirmation_phrase.toUpperCase() !== 'DELETE') {
      throw new AppError(400, "Please type 'DELETE' to confirm account deletion.");
    }

    // 1. Gather all order IDs for cascade cleanup
    const orders = await prisma.order.findMany({
      where: { buyer_id },
      select: { order_id: true },
    });
    const orderIds = orders.map((o) => o.order_id);

    // 2. Perform PostgreSQL Cascade Deletion atomically
    await prisma.$transaction(async (tx) => {
      // Delete order items
      if (orderIds.length > 0) {
        await tx.orderItem.deleteMany({
          where: { order_id: { in: orderIds } },
        });
      }

      // Delete orders
      await tx.order.deleteMany({
        where: { buyer_id },
      });

      // Delete bookings
      await tx.booking.deleteMany({
        where: { buyer_id },
      });

      // Delete carts & watchlists
      await tx.buyerCart.deleteMany({
        where: { buyer_id },
      });

      // Delete addresses
      await tx.buyerAddress.deleteMany({
        where: { buyer_id },
      });

      // Delete OTPs associated with this buyer
      await tx.otp.deleteMany({
        where: {
          OR: [
            { key: { contains: buyer_id } },
            { key: { contains: user.buyer_email } },
            { key: { contains: user.buyer_phone_number } },
          ],
        },
      });

      // Finally, delete the core BuyerUser record
      await tx.buyerUser.delete({
        where: { buyer_id },
      });
    });

    // 3. Perform MongoDB Cascade Deletion across all document collections
    try {
      if (mongoose.connection.readyState === mongoose.ConnectionStates.connected) {
        const db = mongoose.connection.db;

        const mongoDeletionTasks: Promise<any>[] = [
          BuyerProfileModel.deleteMany({ buyer_id }),
          BuyerSessionModel.deleteMany({ buyer_id }),
          BuyerActivityLogModel.deleteMany({ buyer_id }),
          BuyerSecurityLogModel.deleteMany({ buyer_id }),
          WishlistProductModel.deleteMany({ buyer_id }),
          WishlistServiceModel.deleteMany({ buyer_id }),
          CustomerInquiryModel.deleteMany({ buyer_id }),
          BuyerMessageModel.deleteMany({
            $or: [{ message_sender_id: buyer_id }, { message_receiver_id: buyer_id }],
          }),
          ConversationModel.deleteMany({
            $or: [{ participants: buyer_id }, { message_sender_id: buyer_id }],
          }),
          NotificationModel.deleteMany({
            $or: [{ notification_recipient_id: buyer_id }, { actor_id: buyer_id }],
          }),
          OtpVerificationModel.deleteMany({
            $or: [
              { recipient: user.buyer_email },
              { recipient: user.buyer_phone_number },
              { 'metadata.buyer_id': buyer_id },
            ],
          }),
        ];

        // Also purge reviews, review votes, review reports, and shipments from shared collections
        if (db) {
          mongoDeletionTasks.push(
            db.collection('reviews').deleteMany({
              $or: [{ buyer_id }, { reviewer_id: buyer_id }],
            }),
            db.collection('review_votes').deleteMany({ buyer_id }),
            db.collection('review_reports').deleteMany({ buyer_id }),
          );

          if (orderIds.length > 0) {
            mongoDeletionTasks.push(
              db.collection('shipments').deleteMany({
                order_id: { $in: orderIds },
              }),
            );
          }
        }

        await Promise.allSettled(mongoDeletionTasks);
      }
    } catch (mongoError: any) {
      logger.error(`[deleteAccount] Error removing MongoDB data for buyer ${buyer_id}: ${mongoError.message}`);
    }

    logger.info(`[Buyer Deletion] Successfully deleted buyer ${buyer_id} and all database records.`);

    return {
      success: true,
      buyer_id,
      deleted_at: new Date().toISOString(),
      message: 'Buyer account and all associated data have been permanently removed from all databases.',
    };
  },

  async changePassword(buyer_id: string, payload: ChangeBuyerPasswordInput): Promise<void> {
    const user = await authRepository.findByBuyerId(buyer_id);

    if (!user) {
      throw new AppError(404, 'Buyer profile not found.');
    }

    const currentPasswordMatches = await comparePassword(payload.current_password, user.buyer_password_hash);

    if (!currentPasswordMatches) {
      throw new AppError(400, 'Current password is incorrect.');
    }

    // Schema already validates current_password !== new_password; skip redundant second bcrypt.compare
    const passwordHash = await hashPassword(payload.new_password);
    await authRepository.updateBuyerPassword(buyer_id, passwordHash);
  },

  async getCart(buyer_id: string): Promise<{
    items: BuyerCartItem[];
    total_items: number;
    total_estimated_price: number;
    total_amount?: number;
    currency: string;
    has_price_changes: boolean;
    unavailable_count: number;
  }> {
    const items = await prisma.buyerCart.findMany({
      where: {
        buyer_id,
        is_watchlist: false,
      },
      orderBy: {
        cart_updated_at: 'desc',
      },
    });

    const productIds: string[] = [];
    const serviceIds: string[] = [];
    for (const item of items) {
      if (item.item_type === 'service' || item.product_or_service === 'service') {
        serviceIds.push(item.item_id);
      } else {
        productIds.push(item.item_id);
      }
    }

    const [productsMap, servicesMap] = await Promise.all([
      productIds.length > 0 ? marketplaceService.getProductsByIds(productIds).catch(() => new Map()) : Promise.resolve(new Map()),
      serviceIds.length > 0 ? marketplaceService.getServicesByIds(serviceIds).catch(() => new Map()) : Promise.resolve(new Map()),
    ]);

    const mappedItems: BuyerCartItem[] = items.map((item) => {
      const isServiceType = item.item_type === 'service' || item.product_or_service === 'service';
      const liveService: any = isServiceType ? servicesMap.get(item.item_id) ?? null : null;
      const liveProduct: any = !isServiceType ? productsMap.get(item.item_id) ?? null : null;

        const isService = Boolean(liveService || item.item_type === 'service' || item.product_or_service === 'service');
        const entity = isService ? liveService : liveProduct;

        const isDiscontinued = !entity;
        const isInactive = Boolean(
          entity &&
            (
              (liveProduct && liveProduct.product_status !== 'active' && liveProduct.product_status !== 'published' && liveProduct.product_status !== 'approved') ||
              (liveService && liveService.service_status !== 'active' && liveService.service_status !== 'published' && liveService.service_status !== 'approved')
            )
        );
        const inStock = isDiscontinued
          ? false
          : isService
          ? true
          : Boolean(liveProduct && (liveProduct.product_stock_quantity ?? 0) > 0);
        const inventory_available_quantity = isDiscontinued ? 0 : isService ? 999 : (liveProduct?.product_stock_quantity ?? 0);
        const is_available = !isDiscontinued && !isInactive && inStock;
        const availabilityStatus: 'in_stock' | 'out_of_stock' | 'unavailable' | 'discontinued' =
          isDiscontinued ? 'discontinued' : isInactive ? 'unavailable' : !inStock ? 'out_of_stock' : 'in_stock';

        const livePrice = isDiscontinued
          ? null
          : isService
          ? liveService?.service_price || null
          : (liveProduct?.product_discount_price && liveProduct.product_discount_price > 0
              ? liveProduct.product_discount_price
              : liveProduct?.product_price) ?? null;

        const priceAtAddition = toNumber(item.order_item_price);
        const resolvedUnitPrice = livePrice !== null && livePrice !== undefined ? Number(livePrice) : priceAtAddition;
        const priceChanged = Boolean(
          !isDiscontinued &&
            livePrice !== null &&
            priceAtAddition !== null &&
            Math.abs(Number(livePrice) - priceAtAddition) > 0.009
        );
        const priceDifference = priceChanged ? Number((Number(livePrice) - (priceAtAddition || 0)).toFixed(2)) : 0;

        const resolvedShopId = isService ? (liveService?.provider_id || null) : (liveProduct?.shop_id || null);
        const resolvedThumbnail = isService
          ? (liveService?.service_images?.[0] || item.order_item_thumbnail || '/assets/images/placeholder-product.svg')
          : (liveProduct?.product_images?.[0] || item.order_item_thumbnail || '/assets/images/placeholder-product.svg');

        return {
          item_id: item.item_id,
          item_type: (item.item_type || (isService ? 'service' : 'product')) as 'product' | 'service',
          product_or_service: (item.product_or_service ?? (isService ? 'service' : 'product')) as 'product' | 'service',
          ref_id: String(item.id),
          order_item_name: isService
            ? (liveService?.service_name || item.order_item_name || (isDiscontinued ? 'Discontinued Item' : ''))
            : (liveProduct?.product_name || item.order_item_name || (isDiscontinued ? 'Discontinued Item' : '')),
          order_item_quantity: item.order_item_quantity,
          order_item_price: isDiscontinued ? null : resolvedUnitPrice,
          order_item_currency: item.order_item_currency || 'INR',
          order_item_thumbnail: resolvedThumbnail,
          in_stock: inStock,
          inventory_available_quantity,
          seller_id: isService ? (liveService?.seller_id || null) : (liveProduct?.seller_id || null),
          shop_id: resolvedShopId,
          is_available,
          availability_status: availabilityStatus,
          price_changed: priceChanged,
          original_price: priceAtAddition,
          price_difference: priceDifference,
          cart_created_at: item.cart_created_at,
          cart_updated_at: item.cart_updated_at,
        };
      });

    const availableItems = mappedItems.filter((i) => i.is_available !== false);
    const totalItems = availableItems.reduce((sum, item) => sum + item.order_item_quantity, 0);
    const totalPrice = availableItems.reduce((sum, item) => {
      if (item.order_item_price === null || item.order_item_price === undefined) {
        return sum;
      }
      return sum + item.order_item_price * item.order_item_quantity;
    }, 0);

    const currency = mappedItems[0]?.order_item_currency || 'INR';
    const hasPriceChanges = mappedItems.some((i) => i.price_changed);
    const unavailableCount = mappedItems.filter((i) => i.is_available === false).length;

    return {
      items: mappedItems,
      total_items: totalItems,
      total_estimated_price: Number(totalPrice.toFixed(2)),
      total_amount: Number(totalPrice.toFixed(2)),
      currency,
      has_price_changes: hasPriceChanges,
      unavailable_count: unavailableCount,
    };
  },

  async addCartItem(buyer_id: string, payload: AddCartItemInput): Promise<BuyerCartItem> {
    let resolvedTitle = payload.order_item_name ?? null;
    let resolvedPrice = payload.order_item_price ?? null;
    let resolvedCurrency = payload.order_item_currency ?? 'INR';
    let resolvedThumbnail = payload.order_item_thumbnail ?? null;

    const [, entity, existing] = await Promise.all([
      ensureActiveBuyer(buyer_id),
      payload.item_type === 'service'
        ? marketplaceService.getServiceById(payload.item_id)
        : marketplaceService.getProductById(payload.item_id),
      prisma.buyerCart.findFirst({
        where: {
          buyer_id,
          item_id: payload.item_id,
          item_type: payload.item_type,
          is_watchlist: false,
        },
      }),
    ]);

    if (payload.item_type === 'service') {
      if (!entity) {
        throw new AppError(404, `Service with ID "${payload.item_id}" was not found.`);
      }
      resolvedTitle = (entity as any).name || (entity as any).service_name;
      resolvedPrice = (entity as any).pricing?.salePrice || (entity as any).pricing?.basePrice || (entity as any).pricing?.listPrice || resolvedPrice;
      resolvedCurrency = (entity as any).pricing?.currency || 'INR';
      resolvedThumbnail = (entity as any).media?.thumbnail || resolvedThumbnail;
    } else {
      if (!entity) {
        throw new AppError(404, `Product with ID "${payload.item_id}" was not found in catalog.`);
      }
      if ((entity as any).status && (entity as any).status !== 'active' && (entity as any).status !== 'published') {
        throw new AppError(400, `Product "${(entity as any).name || (entity as any).product_name}" is currently unavailable for purchase.`);
      }
      if ((entity as any).stock && !(entity as any).stock.inStock) {
        throw new AppError(400, `Product "${(entity as any).name || (entity as any).product_name}" is currently out of stock.`);
      }
      resolvedTitle = (entity as any).name || (entity as any).product_name;
      resolvedPrice =
        ((entity as any).pricing?.discountPrice && (entity as any).pricing.discountPrice > 0
          ? (entity as any).pricing.discountPrice
          : (entity as any).pricing?.price) ?? resolvedPrice;
      resolvedCurrency = (entity as any).pricing?.currency || 'INR';
      resolvedThumbnail = (entity as any).media?.thumbnail || resolvedThumbnail;
    }

    if (existing) {
      const updated = await prisma.buyerCart.update({
        where: {
          id: existing.id,
        },
        data: {
          order_item_quantity: Math.min(99, existing.order_item_quantity + payload.order_item_quantity),
          order_item_name: resolvedTitle ?? existing.order_item_name,
          order_item_price: resolvedPrice !== null ? resolvedPrice : existing.order_item_price,
          order_item_currency: resolvedCurrency ?? existing.order_item_currency,
          order_item_thumbnail: resolvedThumbnail ?? existing.order_item_thumbnail,
          product_or_service: payload.item_type,
        },
      });

      return {
        ...toCartItem(updated),
        order_item_name: resolvedTitle || updated.order_item_name || '',
        order_item_price: resolvedPrice !== null ? Number(resolvedPrice) : toNumber(updated.order_item_price),
        order_item_thumbnail: resolvedThumbnail || updated.order_item_thumbnail || '/assets/images/placeholder-product.svg',
        order_item_currency: resolvedCurrency || updated.order_item_currency || 'INR',
        in_stock: true,
        is_available: true,
        availability_status: 'in_stock',
      };
    }

    const created = await prisma.buyerCart.create({
      data: {
        buyer_id,
        item_id: payload.item_id,
        item_type: payload.item_type,
        product_or_service: payload.item_type,
        order_item_quantity: payload.order_item_quantity,
        is_watchlist: false,
        order_item_name: resolvedTitle,
        order_item_price: resolvedPrice,
        order_item_currency: resolvedCurrency,
        order_item_thumbnail: resolvedThumbnail,
      },
    });

    return {
      ...toCartItem(created),
      order_item_name: resolvedTitle || created.order_item_name || '',
      order_item_price: resolvedPrice !== null ? Number(resolvedPrice) : toNumber(created.order_item_price),
      order_item_thumbnail: resolvedThumbnail || created.order_item_thumbnail || '/assets/images/placeholder-product.svg',
      order_item_currency: resolvedCurrency || created.order_item_currency || 'INR',
      in_stock: true,
      is_available: true,
      availability_status: 'in_stock',
    };
  },

  async updateCartItemQuantity(
    buyer_id: string,
    item_id: string,
    payload: UpdateCartQuantityInput,
  ): Promise<BuyerCartItem> {
    await ensureActiveBuyer(buyer_id);
    const isNumeric = /^\d+$/.test(item_id);
    const existing = await prisma.buyerCart.findFirst({
      where: {
        buyer_id,
        is_watchlist: false,
        ...(isNumeric
          ? {
              OR: [{ id: BigInt(item_id) }, { item_id }],
            }
          : { item_id }),
      },
    });

    if (!existing) {
      throw new AppError(404, 'Cart item not found.');
    }

    const updated = await prisma.buyerCart.update({
      where: {
        id: existing.id,
      },
      data: {
        order_item_quantity: payload.order_item_quantity,
      },
    });

    const isService = existing.item_type === 'service' || existing.product_or_service === 'service';
    let entity: any = null;
    try {
      entity = isService
        ? await marketplaceService.getServiceById(existing.item_id)
        : await marketplaceService.getProductById(existing.item_id);
    } catch {
      // Entity lookup fallback when item no longer exists in marketplace
    }

    const livePrice = isService
      ? entity?.pricing?.salePrice || entity?.pricing?.basePrice || entity?.pricing?.listPrice || toNumber(updated.order_item_price)
      : (entity?.pricing?.discountPrice && entity.pricing.discountPrice > 0 ? entity.pricing.discountPrice : entity?.pricing?.price) ??
        toNumber(updated.order_item_price);

    const inStock = isService ? true : entity?.stock?.inStock ?? true;
    const is_available = Boolean(entity && (entity.status === 'active' || entity.status === 'published'));

    return {
      ...toCartItem(updated),
      order_item_name: entity?.name || entity?.product_name || updated.order_item_name || '',
      order_item_price: livePrice !== undefined && livePrice !== null ? Number(livePrice) : null,
      order_item_thumbnail: entity?.media?.thumbnail || updated.order_item_thumbnail || '/assets/images/placeholder-product.svg',
      order_item_currency: entity?.pricing?.currency || updated.order_item_currency || 'INR',
      in_stock: inStock,
      is_available,
      availability_status: is_available ? 'in_stock' : 'out_of_stock',
    };
  },

  async removeCartItem(buyer_id: string, item_id: string): Promise<void> {
    const isNumeric = /^\d+$/.test(item_id);
    const deleted = await prisma.buyerCart.deleteMany({
      where: {
        buyer_id,
        is_watchlist: false,
        ...(isNumeric
          ? {
              OR: [{ id: BigInt(item_id) }, { item_id }],
            }
          : { item_id }),
      },
    });

    if (deleted.count === 0) {
      throw new AppError(404, 'Cart item not found.');
    }
  },

  async clearUnavailableCartItems(buyer_id: string): Promise<{ removed_count: number }> {
    const cart = await this.getCart(buyer_id);
    const unavailableRefIds = cart.items
      .filter((item) => item.is_available === false)
      .map((item) => parseNumericId(item.ref_id));

    if (unavailableRefIds.length === 0) {
      return { removed_count: 0 };
    }

    const deleted = await prisma.buyerCart.deleteMany({
      where: {
        id: { in: unavailableRefIds },
        buyer_id,
        is_watchlist: false,
      },
    });

    return { removed_count: deleted.count };
  },

  async getWishlist(buyer_id: string): Promise<{ items: BuyerWishlistItem[]; total_items: number }> {
    const items = await prisma.buyerCart.findMany({
      where: {
        buyer_id,
        is_watchlist: true,
      },
      orderBy: {
        cart_updated_at: 'desc',
      },
    });

    const productIds: string[] = [];
    const serviceIds: string[] = [];
    for (const item of items) {
      if (item.item_type === 'service' || item.product_or_service === 'service') {
        serviceIds.push(item.item_id);
      } else {
        productIds.push(item.item_id);
      }
    }

    const [productsMap, servicesMap] = await Promise.all([
      productIds.length > 0 ? marketplaceService.getProductsByIds(productIds).catch(() => new Map()) : Promise.resolve(new Map()),
      serviceIds.length > 0 ? marketplaceService.getServicesByIds(serviceIds).catch(() => new Map()) : Promise.resolve(new Map()),
    ]);

    const mappedItems = items.map((item) => {
      const isServiceType = item.item_type === 'service' || item.product_or_service === 'service';
      const entity: any = isServiceType ? servicesMap.get(item.item_id) ?? null : productsMap.get(item.item_id) ?? null;

        const isDiscontinued = !entity;
        const isInactive = Boolean(
          entity?.status &&
            entity.status !== 'active' &&
            entity.status !== 'published' &&
            entity.status !== 'approved'
        );
        const inStock = isDiscontinued
          ? false
          : item.item_type === 'service'
          ? true
          : Boolean(entity?.stock?.inStock && (entity?.stock?.quantity ?? 0) > 0);
        const is_available = !isDiscontinued && !isInactive && inStock;

        const livePrice =
          entity?.pricing?.discountPrice && entity.pricing.discountPrice > 0
            ? entity.pricing.discountPrice
            : entity?.pricing?.salePrice || entity?.pricing?.price || entity?.price || toNumber(item.order_item_price);

        return {
          item_id: item.item_id,
          item_type: (item.item_type || 'product') as 'product' | 'service' | 'shop' | 'provider',
          product_or_service: (item.product_or_service ?? (item.item_type as any)) as 'product' | 'service' | null,
          ref_id: String(item.id),
          order_item_name: entity?.name || entity?.product_name || item.order_item_name || (isDiscontinued ? 'Unavailable Item' : ''),
          order_item_thumbnail: entity?.media?.thumbnail || item.order_item_thumbnail || '/assets/images/placeholder-product.svg',
          order_item_price: isDiscontinued ? null : livePrice !== undefined && livePrice !== null ? Number(livePrice) : null,
          order_item_currency: entity?.pricing?.currency || item.order_item_currency || 'INR',
          in_stock: inStock,
          is_available,
          cart_created_at: item.cart_created_at,
        };
      });

    return {
      items: mappedItems,
      total_items: mappedItems.length,
    };
  },

  async addWishlistItem(buyer_id: string, payload: AddWishlistItemInput): Promise<BuyerWishlistItem> {
    const existing = await prisma.buyerCart.findFirst({
      where: {
        buyer_id,
        item_id: payload.item_id,
        item_type: payload.item_type,
        is_watchlist: true,
      },
    });

    if (existing) {
      return toWatchlistItem(existing);
    }

    const created = await prisma.buyerCart.create({
      data: {
        buyer_id,
        item_id: payload.item_id,
        item_type: payload.item_type,
        product_or_service: payload.product_or_service ?? null,
        order_item_quantity: 1,
        is_watchlist: true,
        order_item_name: payload.order_item_name ?? null,
        order_item_thumbnail: payload.order_item_thumbnail ?? null,
      },
    });

    return toWatchlistItem(created);
  },

  async removeWishlistItem(buyer_id: string, item_id: string): Promise<void> {
    const isNumeric = /^\d+$/.test(item_id);
    const deleted = await prisma.buyerCart.deleteMany({
      where: {
        buyer_id,
        is_watchlist: true,
        ...(isNumeric
          ? {
              OR: [{ id: BigInt(item_id) }, { item_id }],
            }
          : { item_id }),
      },
    });

    if (deleted.count === 0) {
      throw new AppError(404, 'Watchlist item not found.');
    }
  },

  async moveWatchlistItemToCart(buyer_id: string, item_id: string): Promise<BuyerCartItem> {
    const isNumeric = /^\d+$/.test(item_id);
    const existing = await prisma.buyerCart.findFirst({
      where: {
        buyer_id,
        is_watchlist: true,
        ...(isNumeric
          ? {
              OR: [{ id: BigInt(item_id) }, { item_id }],
            }
          : { item_id }),
      },
    });

    if (!existing) {
      throw new AppError(404, 'Watchlist item not found.');
    }

    await prisma.buyerCart.delete({
      where: {
        id: existing.id,
      },
    });

    return this.addCartItem(buyer_id, {
      item_type: (existing.product_or_service ?? existing.item_type) as 'product' | 'service',
      item_id: existing.item_id,
      order_item_name: existing.order_item_name ?? undefined,
      order_item_quantity: 1,
      order_item_price: toNumber(existing.order_item_price) ?? undefined,
      order_item_currency: existing.order_item_currency ?? undefined,
      order_item_thumbnail: existing.order_item_thumbnail ?? undefined,
    });
  },

  async getAddresses(buyer_id: string): Promise<{ items: BuyerAddress[]; total_items: number }> {
    const addresses = await prisma.buyerAddress.findMany({
      where: {
        buyer_id,
      },
      orderBy: [{ address_is_default: 'desc' }, { address_updated_at: 'desc' }],
    });

    return {
      items: addresses.map(toAddress),
      total_items: addresses.length,
    };
  },

  async addAddress(buyer_id: string, payload: AddAddressInput): Promise<BuyerAddress> {
    const buyer = await authRepository.findByBuyerId(buyer_id);

    if (!buyer) {
      throw new AppError(404, 'Buyer profile not found.');
    }

    const existingAddressCount = await prisma.buyerAddress.count({
      where: {
        buyer_id,
      },
    });

    const shouldSetDefault = payload.address_is_default || existingAddressCount === 0;

    const created = await prisma.$transaction(async (tx) => {
      if (shouldSetDefault) {
        await tx.buyerAddress.updateMany({
          where: {
            buyer_id,
            address_is_default: true,
          },
          data: {
            address_is_default: false,
          },
        });
      }

      return tx.buyerAddress.create({
        data: {
          buyer_id,
          address_recipient_name: payload.address_recipient_name,
          address_phone_number: payload.address_phone_number || buyer.buyer_phone_number,
          address_line_1: payload.address_line_1,
          address_line_2: payload.address_line_2 ?? null,
          address_city: payload.address_city,
          address_state: payload.address_state,
          address_pin_code: payload.address_pin_code,
          address_country: payload.address_country,
          address_is_default: shouldSetDefault,
        },
      });
    });

    return toAddress(created);
  },

  async updateAddress(
    buyer_id: string,
    address_id: string,
    payload: UpdateAddressInput,
  ): Promise<BuyerAddress> {
    const buyer = await authRepository.findByBuyerId(buyer_id);

    if (!buyer) {
      throw new AppError(404, 'Buyer profile not found.');
    }

    const id = parseAddressId(address_id);

    const existing = await prisma.buyerAddress.findFirst({
      where: {
        address_id: id,
        buyer_id,
      },
    });

    if (!existing) {
      throw new AppError(404, 'Address not found.');
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (payload.address_is_default === true) {
        await tx.buyerAddress.updateMany({
          where: {
            buyer_id,
            address_is_default: true,
          },
          data: {
            address_is_default: false,
          },
        });
      }

      return tx.buyerAddress.update({
        where: {
          address_id: id,
        },
        data: {
          ...(payload.address_recipient_name !== undefined ? { address_recipient_name: payload.address_recipient_name } : {}),
          address_phone_number: payload.address_phone_number || buyer.buyer_phone_number,
          ...(payload.address_line_1 !== undefined ? { address_line_1: payload.address_line_1 } : {}),
          ...(payload.address_line_2 !== undefined ? { address_line_2: payload.address_line_2 } : {}),
          ...(payload.address_city !== undefined ? { address_city: payload.address_city } : {}),
          ...(payload.address_state !== undefined ? { address_state: payload.address_state } : {}),
          ...(payload.address_pin_code !== undefined ? { address_pin_code: payload.address_pin_code } : {}),
          ...(payload.address_country !== undefined ? { address_country: payload.address_country } : {}),
          ...(payload.address_is_default !== undefined ? { address_is_default: payload.address_is_default } : {}),
        },
      });
    });

    return toAddress(updated);
  },

  async deleteAddress(buyer_id: string, address_id: string): Promise<void> {
    const id = parseAddressId(address_id);

    const existing = await prisma.buyerAddress.findFirst({
      where: {
        address_id: id,
        buyer_id,
      },
    });

    if (!existing) {
      throw new AppError(404, 'Address not found.');
    }

    await prisma.$transaction(async (tx) => {
      await tx.buyerAddress.delete({
        where: {
          address_id: id,
        },
      });

      if (existing.address_is_default) {
        const fallback = await tx.buyerAddress.findFirst({
          where: {
            buyer_id,
          },
          orderBy: {
            address_updated_at: 'desc',
          },
        });

        if (fallback) {
          await tx.buyerAddress.update({
            where: {
              address_id: fallback.address_id,
            },
            data: {
              address_is_default: true,
            },
          });
        }
      }
    });
  },

  async setDefaultAddress(buyer_id: string, address_id: string): Promise<BuyerAddress> {
    const id = parseAddressId(address_id);
    const existing = await prisma.buyerAddress.findFirst({
      where: {
        address_id: id,
        buyer_id,
      },
    });

    if (!existing) {
      throw new AppError(404, 'Address not found.');
    }

    const updated = await prisma.$transaction(async (tx) => {
      await tx.buyerAddress.updateMany({
        where: {
          buyer_id,
          address_is_default: true,
        },
        data: {
          address_is_default: false,
        },
      });

      return tx.buyerAddress.update({
        where: {
          address_id: id,
        },
        data: {
          address_is_default: true,
        },
      });
    });

    return toAddress(updated);
  },

  async getOrders(buyer_id: string, options?: { page?: number; limit?: number }) {
    const page = options?.page && options.page > 0 ? options.page : 1;
    const hasPagination = Boolean(options?.page !== undefined || options?.limit !== undefined);
    const limit = Math.min(100, Math.max(1, options?.limit ?? (hasPagination ? 20 : 50)));
    const skip = (page - 1) * limit;

    const [orders, total]: [any[], number] = await Promise.all([
      prisma.order.findMany({
        where: { buyer_id },
        include: {
          order_items: true,
          order_events: { orderBy: { created_at: 'asc' } },
        } as any,
        orderBy: { order_created_at: 'desc' },
        skip,
        take: limit,
      }),
      prisma.order.count({ where: { buyer_id } }),
    ]);

    // Batched lightweight shop metadata + active delivery OTP lookup
    const shopIds = Array.from(
      new Set(orders.map((o) => o.shop_id).filter((id): id is string => typeof id === 'string' && id.trim().length > 0)),
    );
    const shopMetaMap = new Map<string, { shop_id: string; shop_name: string; shop_slug: string | null; shop_logo_url: string | null }>();
    const [shopDocs, activeDeliveryOtpMap] = await Promise.all([
      shopIds.length > 0 && mongoose.connection.readyState === mongoose.ConnectionStates.connected && mongoose.connection.db
        ? mongoose.connection.db
            .collection('shops')
            .find(
              { shop_id: { $in: shopIds } },
              { projection: { shop_id: 1, shop_name: 1, shop_slug: 1, slug: 1, shop_logo_url: 1 } },
            )
            .toArray()
            .catch(() => [])
        : Promise.resolve([]),
      fetchActiveOtpMapByEntity(buyer_id, 'delivery_otp'),
    ]);

    for (const s of shopDocs as any[]) {
      if (s.shop_id) {
        shopMetaMap.set(String(s.shop_id), {
          shop_id: String(s.shop_id),
          shop_name: String(s.shop_name || 'Marketplace Shop'),
          shop_slug: (s.shop_slug || s.slug || null) as string | null,
          shop_logo_url: (s.shop_logo_url || null) as string | null,
        });
      }
    }

    return {
      items: orders.map((order: any) => {
        const publicOrderNumber = getPublicOrderNumber(order.order_number, order.order_id);
        const isTerminal = ['delivered', 'cancelled', 'returned', 'refunded'].includes(
          String(order.order_status || '').toLowerCase(),
        );
        const activeNotifOtp = isTerminal
          ? undefined
          : activeDeliveryOtpMap.get(order.order_id) || activeDeliveryOtpMap.get(publicOrderNumber);
        const eventOtpMeta = isTerminal
          ? { delivery_otp: null, delivery_otp_expires_at: null, delivery_agent_name: null }
          : extractOrderOtpMetaFromEvents(order.order_events);

        return {
          ...order,
          order_number: publicOrderNumber,
          order_total_amount: Number(order.order_total_amount),
          delivery_otp: activeNotifOtp?.otp_code || eventOtpMeta.delivery_otp,
          delivery_otp_expires_at: activeNotifOtp?.expires_at || eventOtpMeta.delivery_otp_expires_at,
          delivery_agent_name: activeNotifOtp?.agent_name || eventOtpMeta.delivery_agent_name,
          shop_summary: order.shop_id ? (shopMetaMap.get(String(order.shop_id)) ?? null) : null,
          order_items: (order.order_items || []).map((item: any) => ({
            ...item,
            order_item_price: Number(item.order_item_price),
            order_item_total_amount: Number(item.order_item_total_amount),
            order_item_thumbnail: item.order_item_thumbnail || '/assets/images/placeholder-product.svg',
          })),
          order_events: (order.order_events || []).map((e: any) => ({
            event_id: e.event_id,
            order_id: e.order_id,
            previous_status: e.previous_status,
            status: e.new_status,
            new_status: e.new_status,
            actor_type: e.actor_type,
            changed_by: e.changed_by,
            message: e.message,
            created_at: e.created_at,
          })),
        };
      }),
      total_items: total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  },

  async getOrderById(buyer_id: string, order_id: string) {
    const order: any = await prisma.order.findFirst({
      where: {
        buyer_id,
        OR: [{ order_id }, { order_number: order_id }],
      } as any,
      include: {
        order_items: true,
        order_events: { orderBy: { created_at: 'asc' } },
      } as any,
    });

    if (!order) {
      throw new AppError(404, 'Order not found.');
    }

    const publicOrderNumber = getPublicOrderNumber(order.order_number, order.order_id);
    const isTerminal = ['delivered', 'cancelled', 'returned', 'refunded'].includes(
      String(order.order_status || '').toLowerCase(),
    );
    const activeOtpMap = isTerminal ? new Map() : await fetchActiveOtpMapByEntity(buyer_id, 'delivery_otp');
    const activeNotifOtp = activeOtpMap.get(order.order_id) || activeOtpMap.get(publicOrderNumber);
    const eventOtpMeta = isTerminal
      ? { delivery_otp: null, delivery_otp_expires_at: null, delivery_agent_name: null }
      : extractOrderOtpMetaFromEvents(order.order_events);

    return {
      ...order,
      order_number: publicOrderNumber,
      order_total_amount: Number(order.order_total_amount),
      delivery_otp: activeNotifOtp?.otp_code || eventOtpMeta.delivery_otp,
      delivery_otp_expires_at: activeNotifOtp?.expires_at || eventOtpMeta.delivery_otp_expires_at,
      delivery_agent_name: activeNotifOtp?.agent_name || eventOtpMeta.delivery_agent_name,
      order_items: (order.order_items || []).map((item: any) => ({
        ...item,
        order_item_price: Number(item.order_item_price),
        order_item_total_amount: Number(item.order_item_total_amount),
        order_item_thumbnail: item.order_item_thumbnail || '/assets/images/placeholder-product.svg',
      })),
      order_events: (order.order_events || []).map((e: any) => ({
        event_id: e.event_id,
        order_id: e.order_id,
        previous_status: e.previous_status,
        status: e.new_status,
        new_status: e.new_status,
        actor_type: e.actor_type,
        changed_by: e.changed_by,
        message: e.message,
        created_at: e.created_at,
      })),
    };
  },

  async getOrderTracking(buyer_id: string, order_id: string) {
    const order: any = await prisma.order.findFirst({
      where: {
        buyer_id,
        OR: [{ order_id }, { order_number: order_id }],
      } as any,
      include: {
        order_items: true,
        order_events: { orderBy: { created_at: 'asc' } },
      } as any,
    });

    if (!order) {
      throw new AppError(404, 'Order not found.');
    }

    const publicOrderNumber = getPublicOrderNumber(order.order_number, order.order_id);
    const events = (order.order_events || []).map((e: any) => ({
      event_id: e.event_id,
      order_id: e.order_id,
      previous_status: e.previous_status,
      status: e.new_status,
      new_status: e.new_status,
      actor_type: e.actor_type,
      changed_by: e.changed_by,
      message: e.message,
      timestamp: e.created_at,
      created_at: e.created_at,
    }));

    // Standard progression steps for timeline
    const timelineStepDefs = [
      { key: 'pending', label: 'Order Placed', description: 'Order received and waiting for seller review' },
      { key: 'confirmed', label: 'Order Confirmed', description: 'Seller confirmed order and accepted fulfillment' },
      { key: 'processing', label: 'Processing', description: 'Items being picked and prepared in warehouse' },
      { key: 'packed', label: 'Packed', description: 'Package boxed, weighed, and shipping label attached' },
      { key: 'pickup_requested', label: 'Ready for Pickup', description: 'Courier partner scheduled for consignment pickup' },
      { key: 'shipped', label: 'Shipped', description: 'Package dispatched from merchant fulfillment center' },
      { key: 'in_transit', label: 'In Transit', description: 'Consignment moving through logistics network hubs' },
      { key: 'out_for_delivery', label: 'Out for Delivery', description: 'Courier executive assigned and delivering package today' },
      { key: 'delivered', label: 'Delivered', description: 'Package delivered to recipient' },
    ];

    const currentStatus = order.order_status.toLowerCase();
    const isCancelled = currentStatus === 'cancelled';
    const isReturned = currentStatus === 'returned';
    const isRefunded = currentStatus === 'refunded';

    // Map of event timestamps by status
    const eventTimeMap: Record<string, Date> = {};
    const eventMessageMap: Record<string, string> = {};
    for (const evt of events) {
      if (!eventTimeMap[evt.new_status]) {
        eventTimeMap[evt.new_status] = evt.created_at;
      }
      if (evt.message) {
        eventMessageMap[evt.new_status] = evt.message;
      }
    }

    const currentStepIndex = timelineStepDefs.findIndex((step) => step.key === currentStatus);

    const milestones = timelineStepDefs.map((step, idx) => {
      const stepHasEvent = Boolean(eventTimeMap[step.key]);
      let isCompleted = false;
      let isCurrent = false;

      if (!isCancelled && !isReturned && !isRefunded) {
        if (currentStepIndex >= 0) {
          isCompleted = idx <= currentStepIndex;
          isCurrent = idx === currentStepIndex;
        } else {
          isCompleted = stepHasEvent;
        }
      } else {
        isCompleted = stepHasEvent;
      }

      return {
        key: step.key,
        label: step.label,
        description: eventMessageMap[step.key] || step.description,
        is_completed: isCompleted,
        is_current: isCurrent,
        timestamp: eventTimeMap[step.key] || null,
      };
    });

    const isTerminal = isCancelled || isReturned || isRefunded || currentStatus === 'delivered';
    const activeOtpMap = isTerminal ? new Map() : await fetchActiveOtpMapByEntity(buyer_id, 'delivery_otp');
    const activeNotifOtp = activeOtpMap.get(order.order_id) || activeOtpMap.get(publicOrderNumber);
    const eventOtpMeta = isTerminal
      ? { delivery_otp: null, delivery_otp_expires_at: null, delivery_agent_name: null }
      : extractOrderOtpMetaFromEvents(order.order_events);

    return {
      order_id: order.order_id,
      order_number: publicOrderNumber,
      delivery_id: order.delivery_id,
      delivery_otp: activeNotifOtp?.otp_code || eventOtpMeta.delivery_otp,
      delivery_otp_expires_at: activeNotifOtp?.expires_at || eventOtpMeta.delivery_otp_expires_at,
      delivery_agent_name: activeNotifOtp?.agent_name || eventOtpMeta.delivery_agent_name,
      order_status: order.order_status,
      order_shipping_status: order.order_shipping_status,
      order_payment_status: order.order_payment_status,
      order_payment_method: order.order_payment_method,
      order_total_amount: Number(order.order_total_amount),
      items_count: ((order as any).order_items || []).length,
      order_items: ((order as any).order_items || []).map((item: any) => ({
        ...item,
        order_item_price: Number(item.order_item_price),
        order_item_total_amount: Number(item.order_item_total_amount),
        order_item_thumbnail: item.order_item_thumbnail || '/assets/images/placeholder-product.svg',
      })),
      order_shipping_address: order.order_shipping_address,
      created_at: order.order_created_at,
      updated_at: order.order_updated_at,
      is_cancelled: isCancelled,
      is_returned: isReturned,
      is_refunded: isRefunded,
      milestones,
      events,
    };
  },

  async cancelOrder(buyer_id: string, order_id: string) {
    const order: any = await prisma.order.findFirst({
      where: {
        buyer_id,
        OR: [{ order_id }, { order_number: order_id }],
      } as any,
      include: { order_items: true },
    });

    if (!order) {
      throw new AppError(404, 'Order not found.');
    }

    const validation = validateStatusTransition(order.order_status, 'cancelled', 'buyer');
    if (!validation.valid) {
      throw new AppError(400, validation.errorMessage || `Order cannot be cancelled in status ${order.order_status}.`);
    }

    const updated: any = await prisma.$transaction(async (tx) => {
      const updatedOrder = await tx.order.update({
        where: { order_id: order.order_id },
        data: {
          order_status: 'cancelled',
          order_shipping_status: 'cancelled',
          order_payment_status: order.order_payment_status === 'paid' ? 'refunded' : order.order_payment_status,
          order_updated_at: new Date(),
        },
        include: { order_items: true, order_events: { orderBy: { created_at: 'asc' } } } as any,
      });

      await (tx as any).orderEvent.create({
        data: {
          event_id: generateEventId(),
          order_id: order.order_id,
          previous_status: order.order_status,
          new_status: 'cancelled',
          actor_type: 'buyer',
          changed_by: buyer_id,
          message: 'Order cancelled by customer.',
        },
      });

      return updatedOrder;
    });

    void notifySellerOrderCancelled({
      order_id: updated.order_id,
      seller_id: updated.seller_id,
      items: ((updated as any).order_items || []).map((i: any) => ({
        product_id: i.product_id,
        order_item_quantity: i.order_item_quantity,
      })),
    });

    return {
      ...updated,
      order_number: getPublicOrderNumber(updated.order_number, updated.order_id),
      order_total_amount: Number(updated.order_total_amount),
      order_items: ((updated as any).order_items || []).map((item: any) => ({
        ...item,
        order_item_price: Number(item.order_item_price),
        order_item_total_amount: Number(item.order_item_total_amount),
      })),
    };
  },

  async createOrder(buyer_id: string, payload: CreateOrderInput) {
    const [, existingOrder, address]: [BuyerUser, any, PrismaBuyerAddress | null] = await Promise.all([
      ensureActiveBuyer(buyer_id),
      payload.idempotency_key
        ? prisma.order.findFirst({
            where: { buyer_id, idempotency_key: payload.idempotency_key } as any,
            include: {
              order_items: true,
              order_events: { orderBy: { created_at: 'asc' } },
            } as any,
          })
        : Promise.resolve(null),
      prisma.buyerAddress.findFirst({
        where: { address_id: parseAddressId(payload.address_id), buyer_id },
      }),
    ]);

    if (existingOrder) {
      logger.info(`[Idempotency] Returning existing order #${existingOrder.order_id} for key ${payload.idempotency_key}`);
      return {
        ...existingOrder,
        order_number: getPublicOrderNumber(existingOrder.order_number, existingOrder.order_id),
        order_total_amount: Number(existingOrder.order_total_amount),
        order_items: (existingOrder.order_items || []).map((item: any) => ({
          ...item,
          order_item_price: Number(item.order_item_price),
          order_item_total_amount: Number(item.order_item_total_amount),
          order_item_thumbnail: item.order_item_thumbnail || '/assets/images/placeholder-product.svg',
        })),
        order_events: (existingOrder.order_events || []).map((e: any) => ({
          event_id: e.event_id,
          order_id: e.order_id,
          previous_status: e.previous_status,
          status: e.new_status,
          new_status: e.new_status,
          actor_type: e.actor_type,
          changed_by: e.changed_by,
          message: e.message,
          created_at: e.created_at,
        })),
      };
    }

    if (!address) {
      throw new AppError(400, 'Invalid address selected');
    }

    const paymentMethod = payload.order_payment_method ?? 'card';
    let resolvedShopId: string | null = payload.shop_id || null;
    const generatedOrderNum = generateOrderNumber();

    // --- Direct Buy-Now flow (no cart) ---
    if (payload.buy_now_item) {
      const item = payload.buy_now_item;
      const product = await marketplaceService.getProductById(item.item_id);
      if (!product) {
        throw new AppError(404, `Product "${item.order_item_name || item.item_id}" was not found in catalog.`);
      }
      if (product.product_status && product.product_status !== 'active' && product.product_status !== 'published') {
        throw new AppError(400, `Product "${product.product_name}" is currently unavailable for purchase.`);
      }
      if (product.product_stock_quantity !== undefined && product.product_stock_quantity < item.order_item_quantity) {
        throw new AppError(400, `Insufficient stock for "${product.product_name}". Available: ${product.product_stock_quantity}, requested: ${item.order_item_quantity}`);
      }

      const authoritativeUnitPrice =
        product.product_discount_price && product.product_discount_price > 0
          ? product.product_discount_price
          : product.product_price;

      if (!authoritativeUnitPrice || authoritativeUnitPrice <= 0) {
        throw new AppError(400, `Product "${product.product_name}" has no valid pricing configured in the catalog.`);
      }

      const lineTotal = Number((authoritativeUnitPrice * item.order_item_quantity).toFixed(2));
      resolvedShopId = resolvedShopId || product.shop_id || null;
      const seller_id = payload.seller_id && payload.seller_id !== 'unknown' ? payload.seller_id : (product.seller_id || 'unknown');

      const deductRes = await deductSellerInventory([{ product_id: item.item_id, order_item_quantity: item.order_item_quantity }]);
      if (!deductRes.success) {
        throw new AppError(400, deductRes.message || `Unable to reserve stock for "${product.product_name}". Item may be out of stock.`);
      }

      const order: any = await prisma.$transaction(async (tx) => {
        return tx.order.create({
          data: {
            order_number: generatedOrderNum,
            idempotency_key: payload.idempotency_key || null,
            buyer_id,
            seller_id,
            shop_id: resolvedShopId,
            order_total_amount: lineTotal,
            order_payment_method: paymentMethod,
            order_payment_status: paymentMethod === 'cod' ? 'pending' : 'paid',
            order_status: 'pending',
            order_shipping_status: 'pending',
            order_shipping_address: toAddress(address) as any,
            order_items: {
              create: [
                {
                  product_id: item.item_id,
                  order_item_quantity: item.order_item_quantity,
                  order_item_price: authoritativeUnitPrice,
                  order_item_total_amount: lineTotal,
                  order_item_name: product.product_name || item.order_item_name || null,
                  order_item_thumbnail: product.product_images?.[0] || item.order_item_thumbnail || '/assets/images/placeholder-product.svg',
                  item_type: item.item_type || 'product',
                  order_item_currency: item.order_item_currency || 'INR',
                },
              ],
            },
            order_events: {
              create: [
                {
                  event_id: generateEventId(),
                  previous_status: null,
                  new_status: 'pending',
                  actor_type: 'buyer',
                  changed_by: buyer_id,
                  message: 'Order placed by customer via direct buy.',
                },
              ],
            },
          } as any,
          include: {
            order_items: true,
            order_events: { orderBy: { created_at: 'asc' } },
          } as any,
        });
      });

      void notifySellerOrderCreated({
        order_id: order.order_id,
        seller_id,
        shop_id: resolvedShopId,
        order_total_amount: lineTotal,
        items: [
          {
            product_id: item.item_id,
            order_item_quantity: item.order_item_quantity,
            order_item_price: authoritativeUnitPrice,
            order_item_name: product.product_name || item.order_item_name || null,
          },
        ],
        order_shipping_address: order.order_shipping_address,
        order_payment_method: paymentMethod,
      });

      return {
        ...order,
        order_number: getPublicOrderNumber(order.order_number, order.order_id),
        order_total_amount: Number(order.order_total_amount),
        order_items: (order.order_items || []).map((order_item: any) => ({
          ...order_item,
          order_item_price: Number(order_item.order_item_price),
          order_item_total_amount: Number(order_item.order_item_total_amount),
        })),
        order_events: (order.order_events || []).map((e: any) => ({
          event_id: e.event_id,
          order_id: e.order_id,
          previous_status: e.previous_status,
          status: e.new_status,
          new_status: e.new_status,
          actor_type: e.actor_type,
          changed_by: e.changed_by,
          message: e.message,
          created_at: e.created_at,
        })),
      };
    }

    // --- Standard Cart checkout flow ---
    const rawCartItems = await prisma.buyerCart.findMany({
      where: { buyer_id, is_watchlist: false },
      orderBy: { cart_created_at: 'asc' },
    });

    if (rawCartItems.length === 0) {
      throw new AppError(400, 'Your cart is currently empty.');
    }

    let productCartItems = rawCartItems.filter((i) => !i.item_type || i.item_type === 'product');

    // Filter to selected cart item IDs if specified
    if (payload.cart_item_ids && payload.cart_item_ids.length > 0) {
      const selectedIds = new Set(payload.cart_item_ids.map(String));
      productCartItems = productCartItems.filter((i) => selectedIds.has(String(i.id)));
    }

    if (productCartItems.length === 0) {
      throw new AppError(400, 'No products in cart selected to order. Services must be booked separately.');
    }

    const productsMap = await marketplaceService.getProductsByIds(
      productCartItems.map((item) => item.item_id),
    );

    const validatedItems = await Promise.all(
      productCartItems.map(async (cartItem) => {
        const product = productsMap.get(cartItem.item_id) ?? null;
        if (!product) {
          await prisma.buyerCart.deleteMany({
            where: { id: cartItem.id, buyer_id },
          }).catch(() => {});
          throw new AppError(404, `Product "${cartItem.order_item_name || cartItem.item_id}" is no longer available in the catalog and has been removed from your cart. Please review your order.`);
        }
        if (product.product_status && product.product_status !== 'active' && product.product_status !== 'published') {
          throw new AppError(400, `Product "${product.product_name}" is currently unavailable for purchase.`);
        }
        if (product.product_stock_quantity !== undefined && product.product_stock_quantity < cartItem.order_item_quantity) {
          throw new AppError(400, `Insufficient stock for "${product.product_name}". Available: ${product.product_stock_quantity}, requested: ${cartItem.order_item_quantity}`);
        }

        const authoritativePrice =
          product.product_discount_price && product.product_discount_price > 0
            ? product.product_discount_price
            : product.product_price;

        if (!authoritativePrice || authoritativePrice <= 0) {
          throw new AppError(400, `Product "${product.product_name}" does not have valid catalog pricing configured.`);
        }

        const unitPrice = Number(authoritativePrice);
        const totalPrice = Number((unitPrice * cartItem.order_item_quantity).toFixed(2));

        return {
          cartId: cartItem.id,
          product_id: cartItem.item_id,
          order_item_quantity: cartItem.order_item_quantity,
          unitPrice,
          totalPrice,
          order_item_name: product.product_name || cartItem.order_item_name || null,
          order_item_thumbnail: product.product_images?.[0] || cartItem.order_item_thumbnail || '/assets/images/placeholder-product.svg',
          order_item_currency: cartItem.order_item_currency || 'INR',
          shop_id: product.shop_id,
          seller_id: product.seller_id,
        };
      })
    );

    if (!resolvedShopId && validatedItems[0]?.shop_id) {
      resolvedShopId = validatedItems[0].shop_id;
    }

    const seller_id =
      payload.seller_id && payload.seller_id !== 'unknown'
        ? payload.seller_id
        : validatedItems[0]?.seller_id || 'unknown';

    const totalAmount = Number(validatedItems.reduce((sum, item) => sum + item.totalPrice, 0).toFixed(2));
    const productCartIds = validatedItems.map((item) => item.cartId);

    const deductRes = await deductSellerInventory(
      validatedItems.map((item) => ({ product_id: item.product_id, order_item_quantity: item.order_item_quantity }))
    );
    if (!deductRes.success) {
      throw new AppError(400, deductRes.message || 'Failed to reserve inventory for one or more items. Please review your cart.');
    }

    const order: any = await prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          order_number: generatedOrderNum,
          idempotency_key: payload.idempotency_key || null,
          buyer_id,
          seller_id,
          shop_id: resolvedShopId,
          order_total_amount: totalAmount,
          order_payment_method: paymentMethod,
          order_payment_status: paymentMethod === 'cod' ? 'pending' : 'paid',
          order_status: 'pending',
          order_shipping_status: 'pending',
          order_shipping_address: toAddress(address) as any,
          order_items: {
            create: validatedItems.map((item) => ({
              product_id: item.product_id,
              order_item_quantity: item.order_item_quantity,
              order_item_price: item.unitPrice,
              order_item_total_amount: item.totalPrice,
              order_item_name: item.order_item_name,
              order_item_thumbnail: item.order_item_thumbnail,
              item_type: 'product',
              order_item_currency: item.order_item_currency,
            })),
          },
          order_events: {
            create: [
              {
                event_id: generateEventId(),
                previous_status: null,
                new_status: 'pending',
                actor_type: 'buyer',
                changed_by: buyer_id,
                message: 'Order placed by customer from shopping cart.',
              },
            ],
          },
        } as any,
        include: {
          order_items: true,
          order_events: { orderBy: { created_at: 'asc' } },
        } as any,
      });

      await tx.buyerCart.deleteMany({
        where: { id: { in: productCartIds }, buyer_id, is_watchlist: false },
      });

      return created;
    });

    void notifySellerOrderCreated({
      order_id: order.order_id,
      seller_id,
      shop_id: resolvedShopId,
      order_total_amount: totalAmount,
      items: (order.order_items || []).map((i: any) => ({
        product_id: i.product_id,
        order_item_quantity: i.order_item_quantity,
        order_item_price: Number(i.order_item_price),
        order_item_name: i.order_item_name,
      })),
      order_shipping_address: order.order_shipping_address,
      order_payment_method: paymentMethod,
    });

    return {
      ...order,
      order_number: getPublicOrderNumber(order.order_number, order.order_id),
      order_total_amount: Number(order.order_total_amount),
      order_items: (order.order_items || []).map((item: any) => ({
        ...item,
        order_item_price: Number(item.order_item_price),
        order_item_total_amount: Number(item.order_item_total_amount),
      })),
      order_events: (order.order_events || []).map((e: any) => ({
        event_id: e.event_id,
        order_id: e.order_id,
        previous_status: e.previous_status,
        status: e.new_status,
        new_status: e.new_status,
        actor_type: e.actor_type,
        changed_by: e.changed_by,
        message: e.message,
        created_at: e.created_at,
      })),
    };
  },

  async getBookings(buyer_id: string, options?: { page?: number; limit?: number }) {
    const page = options?.page && options.page > 0 ? options.page : 1;
    const hasPagination = Boolean(options?.page !== undefined || options?.limit !== undefined);
    const limit = Math.min(100, Math.max(1, options?.limit ?? (hasPagination ? 20 : 50)));
    const skip = (page - 1) * limit;

    const [bookings, total, activeServiceOtpMap] = await Promise.all([
      prisma.booking.findMany({
        where: { buyer_id },
        orderBy: { booking_created_at: 'desc' },
        skip,
        take: limit,
      }),
      prisma.booking.count({ where: { buyer_id } }),
      fetchActiveOtpMapByEntity(buyer_id, 'service_otp'),
    ]);

    return {
      items: bookings.map((booking: any) => {
        const isTerminal = ['completed', 'cancelled', 'failed'].includes(String(booking.status || '').toLowerCase());
        const activeOtp = isTerminal ? undefined : activeServiceOtpMap.get(booking.booking_id);
        return {
          ...booking,
          price: Number(booking.price),
          service_otp: activeOtp?.otp_code ?? null,
          service_otp_expires_at: activeOtp?.expires_at ?? null,
          executor_name: activeOtp?.agent_name ?? null,
          executor_phone: activeOtp?.agent_phone ?? null,
        };
      }),
      total_items: total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  },

  async createBooking(buyer_id: string, payload: CreateBookingInput) {
    await ensureActiveBuyer(buyer_id);

    const liveService = await marketplaceService.getServiceById(payload.service_id);
    if (!liveService) {
      throw new AppError(404, `Service with ID ${payload.service_id} was not found in catalog.`);
    }

    const authoritativePrice =
      liveService.service_price || payload.price;

    const paymentMethod = String(payload.payment_method || '').trim().toLowerCase();
    const initialPaymentStatus =
      paymentMethod === 'cod' || paymentMethod === 'onsite' || paymentMethod === 'pay_after_service'
        ? 'cod_pending'
        : 'pending';

    const booking = await prisma.booking.create({
      data: {
        buyer_id,
        provider_id: liveService.provider_id || payload.provider_id,
        service_id: payload.service_id,
        service_name: liveService.service_name || null,
        booking_date: new Date(payload.booking_date),
        time_slot: payload.time_slot,
        price: authoritativePrice,
        notes: payload.notes ?? null,
        status: 'pending',
        payment_status: initialPaymentStatus,
      },
    });

    void notifySellerBookingCreated({
      booking_id: booking.booking_id,
      provider_id: booking.provider_id,
      service_id: booking.service_id,
      booking_date: booking.booking_date,
      time_slot: booking.time_slot,
      price: Number(booking.price),
    });

    return booking;
  },

  async cancelBooking(buyer_id: string, booking_id: string) {
    const booking = await prisma.booking.findFirst({
      where: { booking_id, buyer_id },
    });

    if (!booking) {
      throw new AppError(404, 'Booking not found.');
    }

    const cancellableStatuses = ['pending', 'confirmed'];
    if (!cancellableStatuses.includes(booking.status.toLowerCase())) {
      throw new AppError(400, `Booking cannot be cancelled. Current status: ${booking.status}.`);
    }

    const updated = await prisma.booking.update({
      where: { booking_id },
      data: {
        status: 'cancelled',
        completion_status: 'cancelled',
        payment_status: booking.payment_status === 'paid' ? 'refunded' : booking.payment_status,
        booking_updated_at: new Date(),
      },
    });

    void notifySellerBookingCancelled({
      booking_id: updated.booking_id,
      provider_id: updated.provider_id,
    });

    return {
      ...updated,
      price: Number(updated.price),
    };
  },
};